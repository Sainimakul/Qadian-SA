import request from "./interceptor";

export const get    = (path)               => request("GET",    path);
export const post   = (path, body, opts)   => request("POST",   path, body, opts);
export const put    = (path, body)         => request("PUT",    path, body);
export const patch  = (path, body)         => request("PATCH",  path, body);
export const del    = (path)               => request("DELETE", path);
export const upload = (path, form, opts)   => request("POST",   path, form, opts);
