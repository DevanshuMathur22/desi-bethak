'use client';
export type ToastType='success'|'error'|'warning'|'info';
export function notify(type:ToastType,message:string){if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent('desi-toast',{detail:{type,message}}))}
export const toast={success:(message:string)=>notify('success',message),error:(message:string)=>notify('error',message),warning:(message:string)=>notify('warning',message),info:(message:string)=>notify('info',message)};
