FROM postgres:17 AS builder

RUN apt-get update && apt-get install -y --no-install-recommends \
      build-essential \
      git \
      ca-certificates \
      postgresql-server-dev-17 \
    && rm -rf /var/lib/apt/lists/*

RUN git clone --branch v1.3.1 --depth 1 \
      https://github.com/timescale/pg_textsearch.git /tmp/pg_textsearch
WORKDIR /tmp/pg_textsearch
RUN make && make install

FROM postgres:17

COPY --from=builder /usr/lib/postgresql/17/lib/pg_textsearch.so /usr/lib/postgresql/17/lib/pg_textsearch.so
COPY --from=builder /usr/share/postgresql/17/extension/pg_textsearch* /usr/share/postgresql/17/extension/
