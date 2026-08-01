vcl 4.1;

backend seaweedfs {
  .host = "seaweedfs-filer";
  .port = "8333";
}

sub vcl_recv {
  if (req.method != "GET") {
    return (pass);
  }

  if (req.url ~ "\.(ts|m3u8)(\?|$)") {
    return (hash);
  }

  return (pass);
}

sub vcl_hash {
  # Cache by path only, ignoring presigned query params
  hash_data(regsub(req.url, "\?.*$", ""));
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
