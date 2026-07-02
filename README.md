# WEB-AO-261 

### Prerequisites
- Docker Desktop installed **and** running 
#### Start Redis Cache
1. Start a local Redis container:
```bash
docker run --name <container_name> -p <port>:<port> -d <docker_image_name>
# example: docker run --name local-redis -p 9999:9999 redis
```