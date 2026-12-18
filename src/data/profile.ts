export interface ProfileConfig {
  nameEn: string;
  nameCn: string;
  role: string;
  affiliation: string;
  email: string;
  emailDisplay: string;
  githubHandle: string;
  githubUrl: string;
  blogUrl: string;
  blogDisplay: string;
  sourceUrl: string;
  avatarPath: string;
  avatarAlt: string;
  avatarCaption?: string;
  cvUrl?: string;
  metaDescription: string;
  bioParagraphs: string[];
  license: {
    name: string;
    url: string;
  };
}

export const profile: ProfileConfig = {
  nameEn: 'Yiming Lu',
  nameCn: '陆一鸣',
  role: 'B.S. Student in Computer Science',
  affiliation: 'Lanzhou University',
  email: 'luym2026@lzu.edu.cn',
  emailDisplay: 'luym2026@lzu.edu.cn',
  githubHandle: 'luyiming123',
  githubUrl: 'https://github.com/luyiming123',
  blogUrl: 'https://luyiming123.github.io/',
  blogDisplay: 'luyiming123.github.io',
  sourceUrl: 'https://github.com/luyiming123/homepage',
  avatarPath: 'images/avatar.jpg',
  avatarAlt: 'Avatar of Yiming Lu',
  avatarCaption: 'Photoed at Changzhou Senior High School of Jiangsu Province',
  // Place a PDF at public/cv.pdf and uncomment below to display [CV]:
  // cvUrl: 'cv.pdf',
  metaDescription:
    'Academic homepage of Yiming Lu, an undergraduate in Computer Science at Lanzhou University.',
  bioParagraphs: [
    'I am an undergraduate student majoring in Computer Science and Technology at Lanzhou University.',
    'I am currently exploring and learning broadly across computer science and mathematics, and occasionally share expository reading notes and technical writing on my blog.',
  ],
  license: {
    name: 'CC BY-NC-SA 4.0',
    url: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  },
};
