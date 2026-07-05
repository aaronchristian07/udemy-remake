vcl 4.1;

backend seaweedfs {
  .host = "seaweedfs-filer";
  .port = "8888";
}

sub vcl_recv {
  return (pass);
}