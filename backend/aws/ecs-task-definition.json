.PHONY: help install dev test clean docker-build docker-up docker-down migrate db-init

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-20s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

install: ## Install dependencies
	pip install -r requirements.txt

dev: ## Run development server
	uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

test: ## Run tests
	pytest tests/ -v

clean: ## Clean up Python cache files
	find . -type d -name __pycache__ -exec rm -rf {} +
	find . -type f -name "*.pyc" -delete
	find . -type f -name "*.pyo" -delete
	find . -type f -name "*.coverage" -delete
	find . -type d -name "*.egg-info" -exec rm -rf {} +

docker-build: ## Build Docker image
	docker-compose build

docker-up: ## Start Docker containers
	docker-compose up -d

docker-down: ## Stop Docker containers
	docker-compose down

docker-logs: ## View Docker logs
	docker-compose logs -f api

docker-shell: ## Open shell in API container
	docker-compose exec api bash

migrate: ## Create new migration
	alembic revision --autogenerate -m "$(msg)"

migrate-up: ## Apply migrations
	alembic upgrade head

migrate-down: ## Rollback last migration
	alembic downgrade -1

db-init: ## Initialize database tables
	python -m app.db.init_db

db-reset: ## Reset database (WARNING: Deletes all data)
	python -c "from app.db.init_db import reset_database; reset_database()"

format: ## Format code with black
	black app/

lint: ## Lint code with flake8
	flake8 app/

# AWS Deployment commands
ecr-login: ## Login to AWS ECR
	aws ecr get-login-password --region $(AWS_REGION) | docker login --username AWS --password-stdin $(ECR_REGISTRY)

ecr-push: ## Push image to ECR
	docker tag salama-ehr-backend:latest $(ECR_REGISTRY)/salama-ehr-backend:latest
	docker push $(ECR_REGISTRY)/salama-ehr-backend:latest

deploy-staging: ## Deploy to staging
	@echo "Deploying to staging environment..."
	# Add your ECS deployment commands here

deploy-prod: ## Deploy to production
	@echo "Deploying to production environment..."
	# Add your ECS deployment commands here
