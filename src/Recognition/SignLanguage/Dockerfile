# python ML Recognition Server Dockerfile
FROM python:3.11-slim

WORKDIR /app

# install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# copy requirements first for better caching
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# copy application code
COPY websocket_server.py .
COPY model.p .

# expose WebSocket port
EXPOSE 8765

# run the server
CMD ["python", "websocket_server.py"]
