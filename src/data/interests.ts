export interface InterestTopic {
  title: string;
  description: string;
}

export const interestsIntro =
  'My primary research interests lie in Machine Learning, Deep Learning, Reinforcement Learning, Algorithms, and Learning Theory:';

export const interestTopics: InterestTopic[] = [
  {
    title: 'Machine Learning & Deep Learning',
    description:
      'representation learning, neural network architectures, optimization dynamics, and generalization.',
  },
  {
    title: 'Reinforcement Learning',
    description:
      'sequential decision-making, value-based and policy-gradient methods, and exploration.',
  },
  {
    title: 'Algorithms',
    description:
      'algorithmic design, analysis, and computational efficiency.',
  },
  {
    title: 'Learning Theory',
    description:
      'statistical learning theory, generalization bounds, and mathematical foundations of machine learning.',
  },
];
