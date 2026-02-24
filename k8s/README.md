# Kubernetes (K3s) Deployment Guide

This project can be deployed to a Kubernetes or K3s cluster. 

## Prerequisites
1. A running **K3s** cluster.
2. Build the Docker images and make them available to your K3s instance (e.g., using `k3s ctr images import` or pushing to a local registry).

```bash
docker build -t backend:latest ./backend
docker build -t route-opt:latest ./backend/route_opt
docker build -t frontend:latest ./frontend
```

## Deployment Steps

All configurations are located in the `k8s/` directory.

1. **Apply ConfigMaps and Secrets**
   ```bash
   kubectl apply -f k8s/app-configmap.yaml
   kubectl apply -f k8s/app-secrets.yaml
   ```

2. **Deploy Databases**
   ```bash
   kubectl apply -f k8s/db/db-spatial.yaml
   kubectl apply -f k8s/db/db-graph.yaml
   ```

3. **Deploy the Application Layer**
   ```bash
   kubectl apply -f k8s/backend/backend.yaml
   kubectl apply -f k8s/backend/route-opt.yaml
   kubectl apply -f k8s/frontend/frontend.yaml
   ```

4. **Run the Database Seeder**
   Once the database pods are up and running, you can apply the seeder job to populate the initial data.
   ```bash
   kubectl apply -f k8s/backend/adb-seeder.yaml
   ```

5. **Access the Application**
   The frontend is exposed as a `NodePort` service. You can access it via port `30000` on any node IP:
   `http://<Node_IP>:30000`
