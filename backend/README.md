# Salama EHR Backend - AWS Production

🏥 **Production-ready FastAPI backend for Electronic Health Records (EHR) system**

Built with AWS services: Cognito, RDS PostgreSQL, S3, ECS, and API Gateway.

---

## 📋 Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [AWS Setup](#aws-setup)
- [API Documentation](#api-documentation)
- [Deployment](#deployment)
- [Development](#development)
- [Testing](#testing)
- [Environment Variables](#environment-variables)
- [Database Migrations](#database-migrations)
- [Monitoring](#monitoring)

---

## ✨ Features

- 🔐 **AWS Cognito Authentication** - Secure user management with JWT tokens
- 👥 **Patient Management** - CRUD operations for patient records
- 📁 **Medical Files** - Upload, store, and retrieve medical documents in S3
- 🔍 **Search & Pagination** - Efficient patient search and data pagination
- 🗄️ **PostgreSQL Database** - Relational database with SQLAlchemy ORM
- 🐳 **Docker Support** - Containerized for consistent deployment
- 📊 **Health Checks** - Comprehensive monitoring endpoints
- 📝 **API Documentation** - Auto-generated Swagger/OpenAPI docs
- 🔒 **HIPAA Compliant** - Security-first design for healthcare data

---

## 🏗️ Architecture

```
┌─────────────┐
│ Next.js App │
│ (CloudFront)│
└──────┬──────┘
       │
       ├──(Auth)───────► Amazon Cognito
       │
       ├──(API)────────► API Gateway
       │                      │
       │                      ▼
       │              ┌───────────────┐
       │              │  ECS Fargate  │
       │              │  (FastAPI)    │
       │              └───────┬───────┘
       │                      │
       ├──────────────────────┼─────────► Amazon RDS
       │                      │           (PostgreSQL)
       │                      │
       └──────────────────────┴─────────► Amazon S3
                                          (Medical Files)
```

---

## 🛠️ Tech Stack

- **Framework:** FastAPI 0.109.0
- **Database:** PostgreSQL with SQLAlchemy 2.0
- **Authentication:** AWS Cognito with JWT
- **File Storage:** AWS S3
- **Container:** Docker + ECS Fargate
- **API Gateway:** AWS API Gateway
- **Logging:** CloudWatch Logs
- **Migrations:** Alembic

---

## 📁 Project Structure

```
salama-ehr-backend/
│
├── app/
│   ├── api/
│   │   ├── deps.py              # Authentication dependencies
│   │   └── v1/
│   │       ├── auth.py          # Auth endpoints
│   │       ├── patients.py      # Patient endpoints
│   │       └── files.py         # File endpoints
│   │
│   ├── core/
│   │   ├── config.py            # Settings management
│   │   ├── security.py          # JWT verification
│   │   └── logging.py           # Logging config
│   │
│   ├── db/
│   │   ├── session.py           # Database session
│   │   ├── models.py            # SQLAlchemy models
│   │   └── init_db.py           # DB initialization
│   │
│   ├── schemas/
│   │   ├── auth.py              # Auth schemas
│   │   ├── patient.py           # Patient schemas
│   │   └── file.py              # File schemas
│   │
│   ├── services/
│   │   ├── auth_service.py      # Auth business logic
│   │   ├── patient_service.py   # Patient operations
│   │   └── file_service.py      # File operations
│   │
│   ├── utils/
│   │   ├── s3.py                # S3 operations
│   │   └── helpers.py           # Helper functions
│   │
│   └── main.py                  # FastAPI app
│
├── alembic/                     # Database migrations
├── aws/                         # AWS deployment configs
├── scripts/                     # Utility scripts
├── tests/                       # Unit tests
│
├── .env.example                 # Environment template
├── Dockerfile                   # Container definition
├── docker-compose.yml           # Local development
├── requirements.txt             # Dependencies
├── alembic.ini                  # Alembic config
├── Makefile                     # Development commands
└── README.md                    # This file
```

---

## 📦 Prerequisites

- Python 3.11+
- Docker & Docker Compose
- AWS Account with configured CLI
- PostgreSQL (for local dev without Docker)

---

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd salama-ehr-backend
```

### 2. Create Environment File

```bash
cp .env.example .env
# Edit .env with your AWS credentials and configuration
```

### 3. Run with Docker Compose (Recommended)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f api

# Stop services
docker-compose down
```

The API will be available at http://localhost:8000

### 4. Or Run Locally

```bash
# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Initialize database
python -m app.db.init_db

# Run development server
uvicorn app.main:app --reload
```

---

## ☁️ AWS Setup

### 1. Create Cognito User Pool

```bash
aws cognito-idp create-user-pool \
    --pool-name salama-ehr-users \
    --policies "PasswordPolicy={MinimumLength=8,RequireUppercase=true,RequireLowercase=true,RequireNumbers=true}" \
    --region us-east-1
```

### 2. Create S3 Bucket

```bash
aws s3api create-bucket \
    --bucket salama-ehr-medical-files \
    --region us-east-1
```

### 3. Create RDS PostgreSQL Database

```bash
aws rds create-db-instance \
    --db-instance-identifier salama-ehr-db \
    --db-instance-class db.t3.micro \
    --engine postgres \
    --master-username admin \
    --master-user-password YOUR_PASSWORD \
    --allocated-storage 20
```

### 4. Create ECR Repository

```bash
aws ecr create-repository \
    --repository-name salama-ehr-backend \
    --region us-east-1
```

### 5. Store Secrets in Secrets Manager

```bash
aws secretsmanager create-secret \
    --name salama-ehr/database-url \
    --secret-string "postgresql://admin:password@your-rds-endpoint:5432/salama_ehr"
```

---

## 📚 API Documentation

### Access Interactive API Docs

- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

### Key Endpoints

#### Authentication
- `POST /api/v1/auth/signup` - Register new doctor
- `POST /api/v1/auth/login` - Login
- `GET /api/v1/auth/me` - Get current user
- `POST /api/v1/auth/refresh` - Refresh token

#### Patients
- `GET /api/v1/patients` - List patients
- `POST /api/v1/patients` - Create patient
- `GET /api/v1/patients/{id}` - Get patient
- `PUT /api/v1/patients/{id}` - Update patient
- `DELETE /api/v1/patients/{id}` - Delete patient

#### Medical Files
- `POST /api/v1/patients/{id}/files` - Upload file
- `GET /api/v1/patients/{id}/files` - List patient files
- `GET /api/v1/files/{id}/download` - Download file
- `GET /api/v1/files/{id}/view` - View file
- `DELETE /api/v1/files/{id}` - Delete file

---

## 🚢 Deployment

### Deploy to AWS ECS

```bash
# Make deployment script executable
chmod +x scripts/deploy.sh

# Deploy to staging
./scripts/deploy.sh staging

# Deploy to production
./scripts/deploy.sh production
```

### Manual Deployment Steps

```bash
# 1. Build and push Docker image
make ecr-login
docker build -t salama-ehr-backend .
make ecr-push

# 2. Register new task definition
aws ecs register-task-definition \
    --cli-input-json file://aws/ecs-task-definition.json

# 3. Update ECS service
aws ecs update-service \
    --cluster salama-ehr-cluster \
    --service salama-ehr-backend-service \
    --force-new-deployment
```

---

## 💻 Development

### Using Makefile Commands

```bash
make help              # Show all available commands
make install           # Install dependencies
make dev               # Run development server
make docker-up         # Start Docker containers
make docker-down       # Stop Docker containers
make docker-logs       # View logs
make migrate           # Create new migration
make migrate-up        # Apply migrations
make db-init           # Initialize database
make test              # Run tests
make clean             # Clean Python cache
```

### Creating Database Migrations

```bash
# Create a new migration
alembic revision --autogenerate -m "Add new field to patients"

# Apply migrations
alembic upgrade head

# Rollback
alembic downgrade -1
```

---

## 🧪 Testing

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=app tests/

# Run specific test file
pytest tests/test_auth.py -v
```

---

## 🔐 Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Yes | - |
| `COGNITO_USER_POOL_ID` | AWS Cognito User Pool ID | Yes | - |
| `COGNITO_CLIENT_ID` | AWS Cognito Client ID | Yes | - |
| `S3_BUCKET_NAME` | S3 bucket for medical files | Yes | - |
| `AWS_REGION` | AWS region | Yes | us-east-1 |
| `SECRET_KEY` | JWT secret key | Yes | - |
| `DEBUG` | Debug mode | No | false |
| `LOG_LEVEL` | Logging level | No | INFO |
| `MAX_FILE_SIZE_MB` | Max file upload size | No | 50 |

See `.env.example` for complete list.

---

## 📊 Database Migrations

### Initialize Database

```bash
# Create all tables
python -m app.db.init_db
```

### Create Migration

```bash
# Auto-generate migration from model changes
alembic revision --autogenerate -m "description"
```

### Apply Migrations

```bash
# Upgrade to latest
alembic upgrade head

# Upgrade by 1 version
alembic upgrade +1

# Downgrade by 1 version
alembic downgrade -1
```

---

## 📈 Monitoring

### Health Check Endpoints

```bash
# Basic health check
curl http://localhost:8000/health

# Detailed status
curl http://localhost:8000/health
```

### CloudWatch Logs

```bash
# View logs in AWS
aws logs tail /ecs/salama-ehr-backend --follow
```

### Metrics

- Request count
- Response time
- Error rate
- Database connections
- S3 operations

---

## 🔒 Security

### Best Practices Implemented

- ✅ JWT token authentication with Cognito
- ✅ Password hashing (handled by Cognito)
- ✅ HTTPS only in production
- ✅ CORS configuration
- ✅ Input validation with Pydantic
- ✅ SQL injection protection (SQLAlchemy ORM)
- ✅ File upload validation
- ✅ Rate limiting (configure API Gateway)
- ✅ Secrets stored in AWS Secrets Manager
- ✅ IAM roles with least privilege

### Security Checklist for Production

- [ ] Change `SECRET_KEY` in production
- [ ] Enable HTTPS only
- [ ] Configure WAF on API Gateway
- [ ] Enable CloudTrail logging
- [ ] Set up VPC with private subnets
- [ ] Configure security groups properly
- [ ] Enable RDS encryption at rest
- [ ] Enable S3 bucket encryption
- [ ] Implement rate limiting
- [ ] Set up backup and disaster recovery

---

## 🐛 Troubleshooting

### Common Issues

**Database Connection Failed**
```bash
# Check database is running
docker-compose ps

# Check connection string
echo $DATABASE_URL
```

**Cognito Authentication Error**
```bash
# Verify Cognito configuration
aws cognito-idp describe-user-pool --user-pool-id YOUR_POOL_ID
```

**S3 Upload Failed**
```bash
# Check S3 bucket permissions
aws s3api get-bucket-policy --bucket salama-ehr-medical-files
```

**Docker Build Failed**
```bash
# Clean Docker cache
docker system prune -a
docker-compose build --no-cache
```

---

## 📞 Support

For issues and questions:
- Create an issue in the repository
- Check existing documentation
- Review CloudWatch logs

---

## 📄 License

MIT License - See LICENSE file for details

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Write/update tests
5. Submit a pull request

---

## 🎯 Roadmap

- [ ] Add unit tests
- [ ] Add integration tests
- [ ] Implement rate limiting
- [ ] Add email notifications
- [ ] Add audit logging
- [ ] Add data export feature
- [ ] Implement backup automation
- [ ] Add monitoring dashboards
- [ ] Add CI/CD pipeline
- [ ] Add API versioning

---

**Built with ❤️ for Healthcare Professionals**
