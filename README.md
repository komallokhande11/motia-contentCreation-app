# 🚀 Motia Content Creation Pipeline

An intelligent, AI-driven content creation and publishing workflow built with the Motia framework. This application demonstrates advanced multi-language workflow orchestration, combining TypeScript for orchestration and Python for AI/ML operations.

## 🎯 Overview

The Content Creation Pipeline is a sophisticated automation system that:

- **Researches topics** using AI-powered web scraping and analysis
- **Generates content** across multiple platforms using various AI models
- **Ensures quality** through automated fact-checking and plagiarism detection
- **Publishes content** to multiple platforms with cross-platform coordination
- **Tracks performance** using ML-powered analytics and optimization
- **Optimizes strategy** with daily automated insights and recommendations

## 🏗️ Architecture

### Workflow Steps

1. **Content Request** (`content-request.step.ts`) - API endpoint for content requests
2. **Topic Research** (`topic-research.step.py`) - AI-powered research and analysis
3. **AI Content Generation** (`ai-content-generator.step.py`) - Multi-model content creation
4. **Quality Assurance** (`quality-assurance.step.ts`) - Automated quality checks
5. **Content Review** (`ContentReviewUI.tsx`) - Human-in-the-loop review interface
6. **Multi-Platform Publishing** (`multi-platform-publisher.step.ts`) - Cross-platform publishing
7. **Performance Tracking** (`performance-tracker.step.py`) - ML-powered analytics
8. **Strategy Optimization** (`strategy-optimizer.step.ts`) - Daily strategic insights

### Technology Stack

- **Backend**: Node.js + Express + TypeScript
- **AI/ML**: Python + OpenAI + Anthropic + Hugging Face
- **Workflow Engine**: Motia Framework
- **Database**: MongoDB + Redis
- **Frontend**: React + TypeScript + Tailwind CSS
- **APIs**: WordPress, Twitter, LinkedIn, Medium, Newsletter platforms

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- Python 3.8+
- MongoDB (optional, for production)
- Redis (optional, for production)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd motia-content-creation-pipeline
   ```

2. **Install Node.js dependencies**
   ```bash
   npm install
   ```

3. **Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure environment variables**
   ```bash
   cp env.example .env
   # Edit .env with your API keys and configuration
   ```

5. **Build the project**
   ```bash
   npm run build
   ```

6. **Start the application**
   ```bash
   npm run dev
   ```

### Environment Configuration

Create a `.env` file with the following variables:

```env
# AI Services
OPENAI_API_KEY=your_openai_api_key
ANTHROPIC_API_KEY=your_anthropic_api_key
HUGGINGFACE_API_KEY=your_huggingface_api_key

# Platform APIs
WORDPRESS_URL=your_wordpress_site
TWITTER_API_KEY=your_twitter_api_key
LINKEDIN_CLIENT_ID=your_linkedin_client_id

# Notification Services
SLACK_WEBHOOK_URL=your_slack_webhook
DISCORD_WEBHOOK_URL=your_discord_webhook
```

## 📖 Usage

### 1. Start Content Creation Workflow

Send a POST request to `/api/content-request`:

```json
{
  "topic": "The Future of Artificial Intelligence in Healthcare",
  "target_platforms": ["blog", "linkedin", "twitter"],
  "urgency_level": "medium",
  "audience": {
    "demographics": "Healthcare professionals",
    "interests": ["AI", "healthcare", "technology"],
    "expertise_level": "intermediate"
  },
  "content_type": "article",
  "word_count": 1500
}
```

### 2. Monitor Workflow Progress

Check workflow status:
```bash
GET /api/workflow/{workflowId}/status
```

### 3. Review and Approve Content

The system will automatically:
- Research the topic using AI
- Generate platform-specific content
- Perform quality checks
- Present content for human review

### 4. Publish Content

Once approved, content is automatically published to all target platforms with cross-platform coordination.

## 🔧 Development

### Project Structure

```
src/
├── api/                    # API endpoints
├── components/            # React UI components
├── steps/                 # Motia workflow steps
├── types/                 # TypeScript type definitions
├── utils/                 # Utility functions
└── index.ts              # Main application entry point

steps/
├── topic-research.step.py        # Python research step
├── ai-content-generator.step.py  # Python content generation
└── *.step.ts                     # TypeScript workflow steps
```

### Adding New Workflow Steps

1. **Create the step file** in the appropriate directory
2. **Implement the step logic** following the Motia framework patterns
3. **Add to motia.yaml** configuration
4. **Update types** if new data structures are needed

### Testing

```bash
# Run TypeScript tests
npm test

# Run Python tests
python -m pytest tests/

# Run integration tests
npm run test:integration
```

## 🚀 Deployment

### Production Build

```bash
npm run build
npm start
```

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
EXPOSE 3000
CMD ["npm", "start"]
```

### Environment Variables

Ensure all required environment variables are set in your production environment:

- AI service API keys
- Platform API credentials
- Database connection strings
- Notification service webhooks

## 📊 Monitoring and Observability

### Logging

The application uses Winston for structured logging with:
- Console and file output
- Request/response logging
- Workflow step tracking
- Error logging with context

### Health Checks

- `/health` endpoint for basic health status
- Workflow status monitoring
- API endpoint availability

### Performance Metrics

- Content generation time
- Quality check scores
- Publishing success rates
- Platform engagement metrics

## 🔒 Security Considerations

- API key management through environment variables
- Input validation using Zod schemas
- Rate limiting for external API calls
- Circuit breaker patterns for resilience
- Secure content review workflows

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Implement your changes
4. Add tests and documentation
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Motia Framework team for the workflow engine
- OpenAI, Anthropic, and Hugging Face for AI services
- The open-source community for various libraries and tools

## 📞 Support

For questions and support:
- Create an issue in the repository
- Check the documentation
- Review the example configurations

---

**Built with ❤️ using the Motia Framework**
