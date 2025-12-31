FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

COPY services/data_extractor_service/requirements.txt /tmp/requirements.txt
RUN apt-get update && apt-get install -y build-essential && rm -rf /var/lib/apt/lists/* \
    && pip install --no-cache-dir -r /tmp/requirements.txt

COPY MiniProj_611 /app/MiniProj_611
COPY shared /app/shared
COPY services/data_extractor_service/app /app/app

ENV PYTHONPATH=/app:/app/shared \
    LEGACY_DATA_PATH=/app/MiniProj_611

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

