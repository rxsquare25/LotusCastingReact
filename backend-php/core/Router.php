<?php

class Router
{
    private array $routes = [];

    public function add(string $method, string $pattern, array $middlewares, callable|array $handler): void
    {
        $this->routes[] = [
            'method' => strtoupper($method),
            'pattern' => $pattern,
            'middlewares' => $middlewares,
            'handler' => $handler,
        ];
    }

    public function get(string $pattern, callable|array $handler, array $middlewares = []): void
    {
        $this->add('GET', $pattern, $middlewares, $handler);
    }

    public function post(string $pattern, callable|array $handler, array $middlewares = []): void
    {
        $this->add('POST', $pattern, $middlewares, $handler);
    }

    public function put(string $pattern, callable|array $handler, array $middlewares = []): void
    {
        $this->add('PUT', $pattern, $middlewares, $handler);
    }

    public function delete(string $pattern, callable|array $handler, array $middlewares = []): void
    {
        $this->add('DELETE', $pattern, $middlewares, $handler);
    }

    public function dispatch(Request $req): void
    {
        foreach ($this->routes as $route) {
            if ($route['method'] !== $req->method) {
                continue;
            }

            $regex = preg_replace('#:([a-zA-Z0-9_]+)#', '(?P<$1>[^/]+)', $route['pattern']);
            $regex = '#^' . $regex . '$#i';

            if (preg_match($regex, $req->path, $matches)) {
                $params = [];
                foreach ($matches as $key => $value) {
                    if (is_string($key)) {
                        $params[$key] = urldecode($value);
                    }
                }
                $req->params = $params;

                foreach ($route['middlewares'] as $middleware) {
                    $middleware($req);
                }

                $handler = $route['handler'];
                if (is_array($handler)) {
                    [$class, $method] = $handler;
                    $instance = new $class();
                    $instance->$method($req);
                } else {
                    $handler($req);
                }
                return;
            }
        }

        Response::error('Route not found', 404);
    }
}
