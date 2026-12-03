# PARKLEND - PROJECT RULES

## 1. PRIMARY DEVELOPMENT PRINCIPLE
Build the system incrementally using **vertical slices**. Each feature must be implemented end-to-end (Frontend → API Gateway → Backend Service → Database → Tests → Documentation). Do not implement the entire application at once.

## 2. VIBE CODING RULES
Every task must define:
- **Goal**: What is being implemented?
- **Scope**: Which files/services change?
- **Acceptance Criteria**: What must work?
- **Tests**: What tests must pass?
- **Documentation**: What must be updated?
- **Verification**: How will it be manually verified?

After implementation: Compile, Test, Verify API/Frontend, Check Logs, Update DEVELOPMENT_STATUS.md.

## 3. QUALITY GATES
A feature is NOT complete until:
- Code compiles and unit/integration tests pass.
- API works with error handling, logging, and security considered.
- Documentation is updated and no secrets are committed.

## 4. ARCHITECTURAL PRINCIPLES
- Clean Architecture, SOLID, and Domain-driven boundaries.
- Stateless backend services where possible.
- Database-per-service ownership.
- API-first development and Event-driven architecture.
- Idempotency for critical operations (e.g., payments, reservations).

## 5. REPOSITORY STRUCTURE
The project is a monorepo.
- `frontend/web/`: React frontend
- `backend/`: Microservices (`api-gateway`, `identity-service`, `parking-service`, etc.)
- `infrastructure/`: Docker, K8s, Terraform
- `docs/`: Architecture, ADRs, etc.
