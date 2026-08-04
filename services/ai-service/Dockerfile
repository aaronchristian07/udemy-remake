FROM python:3.11-slim AS base

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    HF_HOME=/opt/hf

RUN apt-get update && apt-get install -y --no-install-recommends \
        gcc \
        libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

RUN python -c "from sentence_transformers import SentenceTransformer; SentenceTransformer('all-MiniLM-L6-v2')"

COPY . .

RUN chmod +x scripts/*.sh

EXPOSE 8086 50057

ENTRYPOINT ["sh", "/app/scripts/entrypoint.sh"]

FROM base AS dev
CMD ["watchfiles", "--filter", "python", "python main.py", "app", "main.py"]

FROM base AS prod
CMD ["python", "main.py"]
