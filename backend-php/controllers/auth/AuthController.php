<?php

use PHPMailer\PHPMailer\PHPMailer;

class AuthController
{
    private function generateOTP(): string
    {
        return (string)random_int(100000, 999999);
    }

    private function sendEmail(string $to, string $subject, string $html): bool
    {
        try {
            if (!class_exists(PHPMailer::class)) {
                return @mail($to, $subject, $html, "Content-Type: text/html; charset=UTF-8\r\n");
            }

            $mail = new PHPMailer(true);
            $mail->isSMTP();
            $mail->Host = env('SMTP_HOST', 'smtp.hostinger.com');
            $mail->SMTPAuth = true;
            $mail->Username = env('SMTP_USER', 'otp@rxsquare.in');
            $mail->Password = env('SMTP_PASSWORD', '');
            $mail->SMTPSecure = PHPMailer::ENCRYPTION_SMTPS;
            $mail->Port = (int)env('SMTP_PORT', 465);

            $mail->setFrom(env('SMTP_USER', 'otp@rxsquare.in'), 'RX Square - OTP');
            $mail->addAddress($to);
            $mail->isHTML(true);
            $mail->Subject = $subject;
            $mail->Body = $html;
            $mail->send();
            return true;
        } catch (Throwable $e) {
            error_log("Failed to send email to $to: " . $e->getMessage());
            return false;
        }
    }

    private function issueToken(array $user): string
    {
        $secret = env('JWT_SECRET', 'your-secret-key');
        return JwtHelper::encode([
            'userId' => $user['id'],
            'email' => $user['email'],
            'userType' => $user['user_type'] ?? $user['role'] ?? 'customer',
            'role' => $user['role'] ?? $user['user_type'] ?? 'customer',
        ], $secret);
    }

    private function setAuthCookie(string $token): void
    {
        setcookie('token', $token, [
            'expires' => time() + 604800,
            'path' => '/',
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
    }

    public function register(Request $req): void
    {
        $email = trim((string)($req->body['email'] ?? ''));
        $password = (string)($req->body['password'] ?? '');
        $fullName = trim((string)($req->body['full_name'] ?? $req->body['name'] ?? ''));
        $phone = trim((string)($req->body['phone'] ?? ''));
        $userType = $req->body['user_type'] ?? 'customer';

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 6) {
            Response::error('Valid email and password (min 6 chars) required', 400);
        }

        $existing = executeQuery('SELECT id FROM users WHERE email = ? AND is_deleted = 0', [$email]);
        if (!empty($existing)) {
            Response::error('Email already registered', 409);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $res = executeQuery(
            'INSERT INTO users (full_name, email, phone, password, user_type, role, is_verified, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, NOW())',
            [$fullName, $email, $phone, $hash, $userType, $userType]
        );

        $userId = $res['insertId'];
        $otp = $this->generateOTP();
        executeQuery('UPDATE users SET otp = ?, otp_expires_at = DATE_ADD(NOW(), INTERVAL 10 MINUTE) WHERE id = ?', [$otp, $userId]);
        $this->sendEmail($email, 'Verify Your Email - RX Square', "<h2>Your verification code is: <b>$otp</b></h2>");

        Response::json([
            'success' => true,
            'message' => 'Registration successful. Please verify your email.',
            'userId' => $userId,
        ], 201);
    }

    public function login(Request $req): void
    {
        $email = trim((string)($req->body['email'] ?? ''));
        $password = (string)($req->body['password'] ?? '');

        $rows = executeQuery('SELECT * FROM users WHERE email = ? AND is_deleted = 0 LIMIT 1', [$email]);
        if (empty($rows)) {
            Response::error('Invalid email or password', 401);
        }

        $user = $rows[0];
        if (!password_verify($password, $user['password'] ?? '')) {
            Response::error('Invalid email or password', 401);
        }

        $token = $this->issueToken($user);
        $this->setAuthCookie($token);
        unset($user['password'], $user['otp']);

        Response::json([
            'success' => true,
            'message' => 'Login successful',
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function googleLogin(Request $req): void
    {
        $email = trim((string)($req->body['email'] ?? ''));
        $fullName = trim((string)($req->body['full_name'] ?? $req->body['name'] ?? 'Google User'));
        if (!$email) {
            Response::error('Email is required', 400);
        }

        $rows = executeQuery('SELECT * FROM users WHERE email = ? AND is_deleted = 0 LIMIT 1', [$email]);
        if (empty($rows)) {
            $res = executeQuery(
                'INSERT INTO users (full_name, email, user_type, role, is_verified, created_at) VALUES (?, ?, "customer", "customer", 1, NOW())',
                [$fullName, $email]
            );
            $rows = executeQuery('SELECT * FROM users WHERE id = ? LIMIT 1', [$res['insertId']]);
        }

        $user = $rows[0];
        $token = $this->issueToken($user);
        $this->setAuthCookie($token);
        unset($user['password'], $user['otp']);

        Response::json([
            'success' => true,
            'token' => $token,
            'user' => $user,
        ]);
    }

    public function ssoLogin(Request $req): void
    {
        $this->googleLogin($req);
    }

    public function sendOTP(Request $req): void
    {
        $email = trim((string)($req->body['email'] ?? ''));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Valid email is required', 400);
        }

        $otp = $this->generateOTP();
        executeQuery('UPDATE users SET otp = ?, otp_expires_at = DATE_ADD(NOW(), INTERVAL 10 MINUTE) WHERE email = ?', [$otp, $email]);
        $this->sendEmail($email, 'Verify Your Email - RX Square', "<h2>Your verification code is: <b>$otp</b></h2>");

        Response::json(['success' => true, 'message' => 'OTP sent successfully']);
    }

    public function verifyOTP(Request $req): void
    {
        $email = trim((string)($req->body['email'] ?? ''));
        $otp = trim((string)($req->body['otp'] ?? ''));

        $rows = executeQuery(
            'SELECT * FROM users WHERE email = ? AND otp = ? AND otp_expires_at >= NOW() AND is_deleted = 0 LIMIT 1',
            [$email, $otp]
        );
        if (empty($rows)) {
            Response::error('Invalid or expired OTP', 400);
        }

        $user = $rows[0];
        executeQuery('UPDATE users SET is_verified = 1, otp = NULL, otp_expires_at = NULL WHERE id = ?', [$user['id']]);
        $token = $this->issueToken($user);
        $this->setAuthCookie($token);
        unset($user['password'], $user['otp']);

        Response::json(['success' => true, 'message' => 'OTP verified', 'token' => $token, 'user' => $user]);
    }

    public function forgotPassword(Request $req): void
    {
        $this->sendOTP($req);
    }

    public function verifyResetOTP(Request $req): void
    {
        $email = trim((string)($req->body['email'] ?? ''));
        $otp = trim((string)($req->body['otp'] ?? ''));
        $rows = executeQuery('SELECT id FROM users WHERE email = ? AND otp = ? AND otp_expires_at >= NOW() LIMIT 1', [$email, $otp]);
        if (empty($rows)) {
            Response::error('Invalid or expired OTP', 400);
        }
        Response::json(['success' => true, 'message' => 'OTP verified']);
    }

    public function resetPassword(Request $req): void
    {
        $email = trim((string)($req->body['email'] ?? ''));
        $otp = trim((string)($req->body['otp'] ?? ''));
        $newPassword = (string)($req->body['password'] ?? $req->body['new_password'] ?? '');

        $rows = executeQuery('SELECT id FROM users WHERE email = ? AND otp = ? AND otp_expires_at >= NOW() LIMIT 1', [$email, $otp]);
        if (empty($rows)) {
            Response::error('Invalid or expired OTP', 400);
        }

        $hash = password_hash($newPassword, PASSWORD_BCRYPT);
        executeQuery('UPDATE users SET password = ?, otp = NULL, otp_expires_at = NULL WHERE id = ?', [$hash, $rows[0]['id']]);
        Response::json(['success' => true, 'message' => 'Password reset successful']);
    }

    public function verifyAuth(Request $req): void
    {
        Response::json(['success' => true, 'user' => $req->user]);
    }

    public function getUser(Request $req): void
    {
        $userId = $req->user['userId'] ?? $req->user['id'] ?? null;
        $rows = executeQuery('SELECT id, full_name, email, phone, user_type, role, is_verified, created_at FROM users WHERE id = ? LIMIT 1', [$userId]);
        if (empty($rows)) {
            Response::error('User not found', 404);
        }
        Response::json(['success' => true, 'user' => $rows[0]]);
    }

    public function logout(Request $req): void
    {
        setcookie('token', '', ['expires' => time() - 3600, 'path' => '/']);
        Response::json(['success' => true, 'message' => 'Logged out successfully']);
    }

    public function updateVendorProfile(Request $req): void
    {
        $userId = $req->body['user_id'] ?? $req->user['userId'] ?? null;
        if (!$userId) {
            Response::error('User ID is required', 400);
        }
        $fullName = $req->body['full_name'] ?? null;
        $phone = $req->body['phone'] ?? null;
        executeQuery('UPDATE users SET full_name = COALESCE(?, full_name), phone = COALESCE(?, phone) WHERE id = ?', [$fullName, $phone, $userId]);
        Response::json(['success' => true, 'message' => 'Vendor profile updated']);
    }
}
