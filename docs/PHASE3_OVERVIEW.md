# Phase 3 Overview: Value Landscape Mapping Lab

## Purpose Statement

The **Value Landscape Mapping Lab** is a specialized system for understanding and visualizing the distribution of values, interests, and preferences across community members. It solves the critical problem of **value alignment discovery** in growing communities by:

1. **Collecting** structured value profiles from members across customizable dimensions
2. **Projecting** high-dimensional value vectors into interpretable 2D/3D visualizations using dimensionality reduction
3. **Identifying** natural clusters and groupings based on value similarity
4. **Enabling** data-driven community splitting, cohort formation, and member matching

This repository is designed to be a reusable organ within a larger "AI-driven community/civilization OS" ecosystem, providing value mapping as a service to other community management, governance, and social coordination systems.

## Current Features (Phase 2)

### Implemented
- **Domain Model**: ValueDimension, MemberValueProfile, LandscapeProjection
- **API Layer**: RESTful endpoints for dimensions, profiles, and projections
- **Projection Engine**: PCA implementation with extensible architecture
- **Visualization**: Interactive 2D scatter plots with member labels
- **Infrastructure**: PostgreSQL database, Docker compose, migrations
- **DX**: Scripts for dev, build, test, seed, and database management
- **Error Handling**: Centralized error handling with proper HTTP status codes
- **Logging**: Structured logging with pino
- **Metrics**: Basic metrics collection for monitoring

### Current Limitations
- Community is just a string ID (not a first-class entity)
- No clustering algorithm implementation
- No historical tracking of value changes over time
- No tagging or categorization system
- Limited to PCA projection (t-SNE and UMAP pending)
- No admin CLI for bulk operations
- No event system for integration with other services
- Limited adapter interfaces for external systems
- Minimal test coverage
- Basic seed data (only 12 members)

## Phase 3 Plan

### 1. Domain Model Expansion
**Expand from 3 to 10+ entities** with rich relationships:

- **Community** (first-class entity)
  - id, name, description, settings, createdAt, archived
  - Owners/admins, member count, active dimensions

- **ValueCluster** (detected groupings)
  - id, communityId, projectionId, algorithm, centroid, memberIds
  - Auto-detected or manually curated clusters

- **Tag** (for flexible categorization)
  - Apply to members, dimensions, or clusters
  - Enable filtering and segmentation

- **AnalysisJob** (async processing)
  - Track long-running projection/clustering jobs
  - Status, progress, results, errors

- **ProjectionSnapshot** (historical tracking)
  - Time-series of landscape changes
  - Compare community evolution over time

- **DimensionTemplate** (reusable dimension sets)
  - Pre-defined dimension collections (e.g., "Startup Values", "Political Compass")

- **MemberNote** (qualitative data)
  - Free-form observations about members or clusters

- **Integration** (external system connections)
  - Webhooks, API keys, sync status

### 2. Multiple Vertical Slices

Implement **3-5 complete end-to-end workflows**:

#### Slice 1: Community Management
- Create/update/archive communities
- Configure dimension templates
- Bulk import members
- Export community data

#### Slice 2: Cluster Detection & Management
- Auto-detect clusters using K-means, DBSCAN
- Manual cluster curation
- Cluster naming and tagging
- Cluster comparison and merging

#### Slice 3: Historical Analysis
- Create periodic snapshots
- Compare landscapes over time
- Track member migration across clusters
- Measure value drift

#### Slice 4: Advanced Projections
- Multiple projection techniques (PCA, t-SNE, UMAP, MDS)
- 3D projections
- Projection parameter tuning
- Batch projection generation

### 3. Extension Points & Integration

Build **adapter interfaces** for ecosystem integration:

- **IProjectionProvider**: Pluggable projection algorithms
- **IClusteringProvider**: Pluggable clustering algorithms
- **INotificationAdapter**: Send alerts on significant changes
- **IStorageAdapter**: External data storage (S3, etc.)
- **IAuthAdapter**: Identity and permission management
- **IAnalyticsAdapter**: Send events to analytics platforms

Implement **domain event system**:
- `CommunityCreated`, `ProfileUpdated`, `ClusterDetected`, `ProjectionGenerated`
- Event handlers for side effects
- Event log for audit trail

### 4. CLI Tool

Create `vlm-cli` for administrative tasks:
- Bulk operations (import, export, migrate)
- Maintenance (cleanup, recompute)
- Analytics (stats, reports)
- Testing utilities (generate fixtures)

### 5. Enhanced DX

- Test data factories for easy test writing
- Development fixtures (realistic multi-scenario data)
- Migration helpers and rollback scripts
- Performance benchmarks
- Load testing utilities

### 6. Comprehensive Testing

Expand from ~5 tests to **50+ tests**:
- Unit tests for all domain logic
- Integration tests for API endpoints
- End-to-end workflow tests
- Performance tests for large datasets
- Projection algorithm accuracy tests

### 7. Rich Seed Data

Create **5-10 realistic scenarios**:
- Small startup (10 members, tight cluster)
- Growing community (50 members, emerging splits)
- Polarized community (100 members, distinct clusters)
- Enterprise team (200 members, department-based)
- Multi-language community (diverse dimensions)

### 8. Comprehensive Documentation

- Architecture Decision Records (ADRs)
- Domain model diagrams
- API reference with examples
- Integration recipes
- Use case walkthroughs
- Performance tuning guide
- Deployment guide

## Success Metrics

By the end of Phase 3, this repository should:
- ✅ Support 1000+ member communities efficiently
- ✅ Provide 5+ projection and 3+ clustering algorithms
- ✅ Have 50+ meaningful tests with >80% coverage
- ✅ Include 100+ seed members across multiple scenarios
- ✅ Offer clear integration points for 5+ external systems
- ✅ Have comprehensive docs (30+ pages across multiple files)
- ✅ Provide CLI with 20+ useful commands
- ✅ Be production-ready with monitoring, logging, error handling

## Integration with Larger Ecosystem

This repository can be combined with:
- **Auth service**: Member identity and permissions
- **Notification hub**: Alerts on cluster changes
- **Governance engine**: Use clusters for voting groups
- **Matching service**: Find value-aligned collaborators
- **AI agent**: Suggest optimal dimension sets
- **Analytics platform**: Track community health metrics

The adapter and event patterns ensure loose coupling while enabling rich integrations.
