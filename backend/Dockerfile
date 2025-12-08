FROM python:3.11-slim

WORKDIR /app

# Install system dependencies (needed for psycopg2 sometimes, though binary usually includes them)
# RUN apt-get update && apt-get install -y libpq-dev gcc && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Set PYTHONPATH to include the current directory so module imports work
ENV PYTHONPATH=/app

CMD ["python", "run.py"]
