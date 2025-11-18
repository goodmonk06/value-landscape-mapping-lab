# Value Landscape Mapping Lab

A laboratory for mapping member values and interests into visual 2D/3D landscapes using dimensionality reduction techniques.

メンバーの価値観・関心領域をマッピングし、コミュニティ全体の「価値観分布地図」を作るラボ。

## Overview

This project helps communities visualize how their members' values align and differ by:

1. **Collecting** member scores across multiple value dimensions
2. **Projecting** high-dimensional value vectors into 2D/3D space using PCA, t-SNE, or UMAP
3. **Visualizing** the landscape to identify clusters, outliers, and value-based groupings

## Use Cases

### Micro-Community Splitting

When a community grows, you might want to split it into smaller, more aligned groups:

1. Collect value profiles from all members
2. Generate a 2D projection of the value landscape
3. Identify natural clusters in the visualization
4. Use clustering algorithms or manual selection to form micro-communities
5. Members in the same region of the landscape share similar values

### Community Health Monitoring

- Track how value distributions change over time
- Identify value drift as new members join
- Spot polarization or fragmentation early

### Member Onboarding

- Help new members find others with aligned values
- Show where they fit in the existing landscape
- Recommend connections based on value proximity

## Tech Stack

- **Backend**: Node.js + Fastify + TypeScript
- **Database**: PostgreSQL + Prisma ORM
- **Frontend**: Next.js 14 (App Router) + React + TailwindCSS
- **Visualization**: Recharts
- **Projection**: PCA (ml-pca), with extensibility for t-SNE/UMAP
- **Infrastructure**: Docker Compose

## Architecture

### Data Model

```typescript
// Value dimensions define the axes of measurement
ValueDimension {
  id: string
  communityId: string
  key: string                  // e.g., "sustainability"
  name: string                 // e.g., "Environmental Sustainability"
  descriptionMarkdown: string
}

// Member profiles store scores for each dimension
MemberValueProfile {
  id: string
  memberId: string
  communityId: string
  scoresJson: Record<string, number>  // { dimensionKey: score }
}

// Projections store the 2D/3D coordinates
LandscapeProjection {
  id: string
  communityId: string
  technique: 'pca' | 'tsne' | 'umap' | 'mock'
  coordinatesJson: Record<string, number[]>  // { memberId: [x, y] }
  metadata: {
    explainedVariance?: number[]
    totalExplainedVariance?: number
  }
}
```

### API Endpoints

**Dimensions**
- `POST /api/dimensions` - Create a value dimension
- `GET /api/dimensions?communityId=X` - List dimensions

**Profiles**
- `POST /api/profiles` - Create/update a member's value profile
- `GET /api/profiles?communityId=X` - List all profiles
- `GET /api/profiles/:memberId?communityId=X` - Get specific profile

**Projections**
- `POST /api/projections` - Generate a new projection
- `GET /api/projections?communityId=X` - List projections
- `GET /api/projections/latest?communityId=X` - Get latest projection

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+
- Docker & Docker Compose

### Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd value-landscape-mapping-lab

# Copy environment variables
cp .env.example .env

# Start PostgreSQL
npm run docker:up

# Install dependencies
npm install

# Generate Prisma client
cd packages/backend
npm run generate

# Run database migrations
npm run migrate

# Seed with example data
npm run seed

# Return to root
cd ../..

# Start development servers (backend + frontend)
npm run dev
```

The backend will be available at `http://localhost:3001` and the frontend at `http://localhost:3000`.

### Docker Setup

```bash
# Start PostgreSQL
npm run docker:up

# Stop PostgreSQL
npm run docker:down

# View Prisma Studio (database GUI)
npm run db:studio
```

## Usage Examples

### 1. Define Value Dimensions

```bash
curl -X POST http://localhost:3001/api/dimensions \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "my-community",
    "key": "sustainability",
    "name": "Environmental Sustainability",
    "descriptionMarkdown": "How much you value environmental protection..."
  }'
```

### 2. Add Member Profiles

```bash
curl -X POST http://localhost:3001/api/profiles \
  -H "Content-Type: application/json" \
  -d '{
    "memberId": "alice",
    "communityId": "my-community",
    "scores": {
      "sustainability": 9,
      "innovation": 8,
      "collaboration": 7,
      "autonomy": 5
    }
  }'
```

### 3. Generate Projection

```bash
curl -X POST http://localhost:3001/api/projections \
  -H "Content-Type: application/json" \
  -d '{
    "communityId": "my-community",
    "technique": "pca",
    "dimensions": 2
  }'
```

### 4. View Results

Open `http://localhost:3000` to see the interactive visualization.

## Example Workflow: Micro-Community Splitting

1. **Survey your community**: Have all members score themselves on value dimensions
2. **Ingest profiles**: Use the API or UI to import all member profiles
3. **Generate projection**: Create a PCA projection to visualize the landscape
4. **Analyze clusters**: Look for natural groupings in the 2D space
5. **Form micro-communities**:
   - Members close together share similar values
   - Create 3-5 micro-communities based on spatial proximity
   - Assign members to the cluster nearest their coordinates

## Seed Data

The project includes seed data with:

- **6 value dimensions**: sustainability, innovation, collaboration, autonomy, social_impact, transparency
- **12 member profiles**: alice, bob, charlie, diana, ethan, fiona, george, hannah, ivan, julia, kevin, laura

Each member has diverse value combinations, creating interesting clusters when projected.

## Development

### Project Structure

```
value-landscape-mapping-lab/
├── packages/
│   ├── backend/           # Fastify API server
│   │   ├── src/
│   │   │   ├── routes/    # API route handlers
│   │   │   ├── services/  # Business logic (projection)
│   │   │   └── index.ts   # Server entry point
│   │   ├── prisma/
│   │   │   ├── schema.prisma  # Database schema
│   │   │   └── seed.ts        # Seed data
│   │   └── package.json
│   └── frontend/          # Next.js UI
│       ├── src/
│       │   ├── app/       # Next.js App Router pages
│       │   └── components/  # React components
│       └── package.json
├── docker-compose.yml     # PostgreSQL setup
├── package.json           # Root workspace config
└── README.md
```

### Running Tests

```bash
# Backend tests
cd packages/backend
npm test

# Run specific test
npm test projection-service.test.ts
```

### Adding a New Projection Technique

1. Install required library (e.g., `ml-tsne`)
2. Add case to `ProjectionService.project()` in `packages/backend/src/services/projection-service.ts`
3. Implement the projection logic
4. Add tests

Example:

```typescript
case 'tsne':
  return this.projectTSNE(data, dimensions);
```

## Roadmap

- [ ] Implement t-SNE projection
- [ ] Implement UMAP projection
- [ ] Add clustering algorithm (K-means, DBSCAN)
- [ ] 3D visualization with Three.js
- [ ] Member profile editing UI
- [ ] Dimension creation UI
- [ ] Export/import value profiles (CSV, JSON)
- [ ] Historical projection comparison
- [ ] AI-powered dimension suggestions

## API Reference

### Response Format

All endpoints return JSON. Successful responses have the following structure:

```json
{
  "id": "uuid",
  "communityId": "string",
  ...
}
```

Error responses:

```json
{
  "error": "Error message here"
}
```

### Status Codes

- `200 OK` - Request successful
- `201 Created` - Resource created
- `400 Bad Request` - Invalid input
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource already exists
- `500 Internal Server Error` - Server error

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

See [LICENSE](LICENSE) file for details.

## Support

For questions or issues:
1. Check existing GitHub issues
2. Create a new issue with detailed description
3. Include error logs and steps to reproduce

---

Built with ❤️ for understanding community values
