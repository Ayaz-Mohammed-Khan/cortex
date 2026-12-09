/**
 * The MLOps & Infrastructure roadmap: the syllabus data for a PLANNED subject.
 *
 * Same shape as the Data Science roadmap in `./roadmap.ts` (a spine of tracks,
 * each with topics and concept bullets, grouped into phases) and read by the
 * same consumers: `src/lib/roadmap-model.ts` (subject page and map),
 * `scripts/audit-syllabus.ts`, and `scripts/check-prerequisites.ts`.
 *
 * The "MLOps & Deployment" track used to be the second track of Data Science's
 * "Ship it" phase. It moved here so MLOps is one subject, not a track inside
 * Data Science plus a separate planned subject of the same name. Nothing is
 * written yet, so every topic shows as planned; a note named after a topic
 * lights it up automatically, exactly as in Data Science. The Data Science
 * capstone still lists this track as a prerequisite (a cross-subject edge in
 * `./prerequisites.ts`).
 */
import type { Phase, Step } from './roadmap';

export const mlopsPhases: Phase[] = [
  {
    name: 'Deploy and operate',
    hue: '#c98a3a',
    tracks: ['MLOps & Deployment'],
  },
];

export const mlopsSpine: Step[] = [
  {
    label: 'MLOps & Deployment',
    difficulty: 'advanced',
    concepts: [
      'What is MLOps and why it matters',
      'Version control with Git & GitHub',
      'Reproducibility with cookiecutter',
      'Data versioning with DVC',
      'ML pipelines & experiment tracking',
      'MLflow & model registry',
      'Containerization with Docker',
      'Kubernetes & container orchestration',
      'CI/CD with GitHub Actions',
      'Deployment on AWS',
      'Monitoring, alerting & retraining',
      'ML technical debt',
    ],
    right: [
      {
        label: 'Version Control',
        difficulty: 'beginner',
        concepts: [
          'What is Git? What is VCS/SCM?',
          'Why Git is needed & types of VCS',
          'Creating and cloning a repo',
          'add, commit, gitignore',
          'Seeing commits (log --oneline)',
          'Branching & merging branches',
          'Undoing changes',
          'Working with a remote repo',
          'Pull requests & collaborating',
        ],
      },
      {
        label: 'Reproducibility & DVC',
        tier: 'advanced',
        difficulty: 'intermediate',
        concepts: [
          'Industry tools',
          'Cookiecutter templates',
          'Benefits in data science',
          'Initialize a Git repository',
          'Set up DVC in your project',
          'Add a dataset to your project',
          'Version your ML pipeline',
          'Track changes & reproduce experiments',
          'DVC with remote storage (S3, GDrive)',
          'DVC repro vs DVC exp run',
        ],
      },
      {
        label: 'MLflow',
        tier: 'advanced',
        difficulty: 'intermediate',
        concepts: [
          'Limitations of DVC',
          'Introduction to MLflow',
          'What can MLflow track',
          'MLflow tracking server',
          'Remote tracking using Dagshub',
          'Remote tracking using AWS',
          'Autologging in MLflow',
          'Hyperparameter tuning in MLflow',
          'Model registry',
        ],
      },
      {
        label: 'Docker & Kubernetes',
        tier: 'advanced',
        difficulty: 'advanced',
        concepts: [
          'What are virtual machines',
          'Containerization & Docker',
          'Deploying a container',
          'Multi-container setups',
          'Monolithic architecture vs microservices',
          'Understanding distributed computing',
          'What is Kubernetes?',
          'Pods, nodes, cluster, control plane',
          'Deploying with kubectl',
          'Service and load balancing',
          'Deployment strategies',
          'Seldon deployments',
        ],
      },
      {
        label: 'CI/CD',
        tier: 'advanced',
        difficulty: 'advanced',
        concepts: [
          'Philosophy behind CI/CD',
          'Setting up GitHub Actions',
          'Workflow setup & YAML files',
          'Integrating CML for version control',
          'Setting secret tokens',
          'Continuous delivery vs deployment',
          'FastAPI, pydantic, joblib, uvicorn',
          'How to write app.py',
          'Model serving',
        ],
      },
      {
        label: 'AWS Deployment',
        difficulty: 'advanced',
        concepts: [
          'IAM',
          'AWS SageMaker',
          'Amazon S3',
          'AWS Lambda',
          'Amazon ECR and ECS',
          'AWS CodePipeline and CodeBuild',
          'Creating an ECR repository & URI',
          'Pulling an ECR repo to EC2',
          'Configuring AWS credentials in secrets',
          'Load balancers & auto scaling',
        ],
      },
      {
        label: 'Monitoring & Drift',
        tier: 'advanced',
        difficulty: 'advanced',
        concepts: [
          'Continuous monitoring: Prometheus, Grafana',
          'Alerting systems',
          'Automated retraining strategies',
          'Rollback design patterns',
          'Feature flags & canary releases',
          'The drift problem',
          'ML technical debt',
        ],
      },
    ],
  },
];
