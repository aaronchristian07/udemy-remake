vcl 4.1;

backend seaweedfs {
  .host = "seaweedfs-filer";
  .port = "8888";
  .probe = {
    .url = "/";
    .interval = 10s;
    .timeout  = 2s;
    .window   = 5;
    .threshold = 3;
  }
}

sub vcl_recv {
  if (req.method != "GET") {
    return (pass);
  }

  if (req.url ~ "\.(ts|m3u8)(\?|$)") {
    set req.http.X-Original-URL = req.url;
    set req.url = regsub(req.url, "\?.*$", "");
    return (hash);
  }

  return (pass);
}

sub vcl_hash {
  hash_data(req.url);
  hash_data(req.http.host);
  return (lookup);
}

sub vcl_backend_response {
  if (bereq.url ~ "\.(ts|m3u8)(\?|$)") {
    set beresp.ttl   = 1h;
    set beresp.grace = 24h;
  }

  if (beresp.status >= 400) {
    set beresp.ttl = 0s;
    set beresp.grace = 0s;
  }

  return (deliver);
}

sub vcl_deliver {
  if (obj.hits > 0) {
    set resp.http.X-Cache = "HIT";
  } else {
    set resp.http.X-Cache = "MISS";
  }
  return (deliver);
}
