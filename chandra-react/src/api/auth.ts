import { publicAxios, privateAxios, privateAxios1, mediaAxios, publicAxiosMedia } from './axios';

export const DoAll = async (data: any) => {
  return privateAxios.post('/doAll', data);
};

export const UploadCrm = async (data: any) => {
  return mediaAxios.post('/UploadCrm', data);
};

export const DoAllNoAu = async (data: any) => {
  return publicAxios.post('/doAll', data);
};

export const UploadCrmNoAu = async (data: any) => {
  return publicAxiosMedia.post('/UploadCrm', data);
};

export const UploadsAws = async (data: any) => {
  return publicAxiosMedia.post('/uploadAws', data);
};
