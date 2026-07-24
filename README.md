# WEB-AO-261 

### Setup
1. Start Docker containers
docker compose --profile infra up -d

2. Open databases
```bash
# in separate terminals
docker exec -it web-ao-261-postgres-master-1 psql -U <auth_user> -d <auth_database_name>
# ex: docker exec -it web-ao-261-postgres-master-1 psql -U esdemy -d esdemy_auth_db

docker exec -it web-ao-261-postgres-master-1 psql -U <course_user> -d <course_database_name>
# ex: docker exec -it web-ao-261-postgres-master-1 psql -U course_user -d esdemy_course_db

docker exec -it web-ao-261-postgres-master-1 psql -U <payment_user> -d <payment_database_name>
# ex: docker exec -it web-ao-261-postgres-master-1 psql -U payment_user -d esdemy_payment_db
```

3. Expose localhost for public access (for midtrans)
```bash
ngrok http <payment_http_port_number>
# ex: ngrok http 8082
```

4. Enter the ngrok URL in sandbox Midtrans' notification URL

5. Follow logs
```bash
# in separate terminals
docker logs web-ao-261-auth-service-1 --follow
docker logs web-ao-261-course-service-1 --follow
docker logs web-ao-261-payment-service-1 --follow
```

### Other commands
- Stop and remove Docker containers
```bash
docker compose --profile infra down
```

- Reload NGINX
```bash
docker exec -it web-ao-261-nginx-1 nginx -s reload
```

- Check status of redis cluster
```bash
docker exec -it web-ao-261-redis-node-1-1 redis-cli -a <redis_password> cluster info | findstr cluster_state
# ex: docker exec -it web-ao-261-redis-node-1-1 redis-cli -a redis_pass cluster info | findstr cluster_state
```

- Full container restart
```bash
docker compose down --remove-orphans
docker container prune -f
docker volume rm web-ao-261_redis-node-1-data web-ao-261_redis-node-2-data web-ao-261_redis-node-3-data web-ao-261_redis-node-4-data web-ao-261_redis-node-5-data web-ao-261_redis-node-6-data
```

- Stop and remove containers and empty volumes
```bash
docker compose --profile infra down -v
```

- Access redis-cli
```bash
docker exec -it web-ao-261-redis-node-1-1 redis-cli -c
AUTH <redis_password>  # ex: AUTH redis_pass
```