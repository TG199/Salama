#!/bin/bash

# Salama EHR Backend Deployment Script
# This script deploys the FastAPI backend to AWS ECS

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Configuration
AWS_REGION=${AWS_REGION:-us-east-1}
ECR_REPOSITORY="salama-ehr-backend"
ECS_CLUSTER="salama-ehr-cluster"
ECS_SERVICE="salama-ehr-backend-service"
ENVIRONMENT=${1:-staging}

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Salama EHR Backend Deployment${NC}"
echo -e "${GREEN}Environment: ${ENVIRONMENT}${NC}"
echo -e "${GREEN}========================================${NC}"

# Step 1: Get AWS Account ID
echo -e "\n${YELLOW}[1/6] Getting AWS Account ID...${NC}"
AWS_ACCOUNT_ID=$(aws sts get-caller-identity --query Account --output text)
echo -e "${GREEN}✓ AWS Account ID: ${AWS_ACCOUNT_ID}${NC}"

# Step 2: Login to ECR
echo -e "\n${YELLOW}[2/6] Logging in to Amazon ECR...${NC}"
aws ecr get-login-password --region ${AWS_REGION} | \
    docker login --username AWS --password-stdin \
    ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com
echo -e "${GREEN}✓ Successfully logged in to ECR${NC}"

# Step 3: Build Docker image
echo -e "\n${YELLOW}[3/6] Building Docker image...${NC}"
docker build -t ${ECR_REPOSITORY}:latest .
echo -e "${GREEN}✓ Docker image built successfully${NC}"

# Step 4: Tag Docker image
echo -e "\n${YELLOW}[4/6] Tagging Docker image...${NC}"
docker tag ${ECR_REPOSITORY}:latest \
    ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}:latest
docker tag ${ECR_REPOSITORY}:latest \
    ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}:${ENVIRONMENT}
echo -e "${GREEN}✓ Docker image tagged${NC}"

# Step 5: Push to ECR
echo -e "\n${YELLOW}[5/6] Pushing Docker image to ECR...${NC}"
docker push ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}:latest
docker push ${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY}:${ENVIRONMENT}
echo -e "${GREEN}✓ Docker image pushed to ECR${NC}"

# Step 6: Update ECS service
echo -e "\n${YELLOW}[6/6] Updating ECS service...${NC}"
aws ecs update-service \
    --cluster ${ECS_CLUSTER} \
    --service ${ECS_SERVICE} \
    --force-new-deployment \
    --region ${AWS_REGION} > /dev/null

echo -e "${GREEN}✓ ECS service updated${NC}"

echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}Deployment Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "\nMonitor deployment status:"
echo -e "aws ecs describe-services --cluster ${ECS_CLUSTER} --services ${ECS_SERVICE} --region ${AWS_REGION}"

exit 0
