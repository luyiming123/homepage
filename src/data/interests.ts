export interface InterestTopic {
  title: string;
  description: string;
}

export const interestsIntro =
  'I am broadly interested in Computer Science, Combinatorics, and the mathematical foundations of computation, with particular focus on the following areas:';

export const interestTopics: InterestTopic[] = [
  {
    title: 'Combinatorics & Discrete Mathematics',
    description:
      'combinatorial structures, enumeration, and discrete methods underlying computer science.',
  },
  {
    title: 'Probability & Stochastic Processes',
    description:
      'measure-theoretic probability, filtrations, martingales, and stopping times.',
  },
  {
    title: 'Algorithms & Theoretical Computer Science',
    description:
      'algorithmic design, computational complexity, and formal reasoning.',
  },
];
