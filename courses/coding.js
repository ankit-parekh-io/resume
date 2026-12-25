// Coding-practice profiles shown next to the academy courses.
// Figures are refreshed with the main portfolio coding statistics.
// `solved` feeds the "Problems solved" total; `items` are earned badges and certificates only.
window.CODING_DATA = {
  platforms: [
    {
      id: 'leet',
      name: 'LeetCode',
      short: 'LeetCode',
      profile: 'https://leetcode.com/u/ankit77parekh/',
      solved: 1692,
      metrics: [
        { label: 'Solved', value: '1692' }
      ],
      difficulty: { easy: 664, medium: 512, hard: 516 },
      items: []
    },
    {
      id: 'hr',
      name: 'HackerRank',
      short: 'HackerRank',
      profile: 'https://www.hackerrank.com/profile/ankit77parekh',
      solved: 286,
      metrics: [
        { label: 'Problem Solving', value: '3★' },
        { label: 'Solved', value: '286' },
        { label: 'Points', value: '14986.29' }
      ],
      stars: [
        { skill: 'Problem Solving', stars: 3 }
      ],
      items: [
        { title: 'Problem Solving · 3 stars', kind: 'badge', label: 'Badge', href: 'https://www.hackerrank.com/profile/ankit77parekh' }
      ]
    },
    {
      id: 'gfg',
      name: 'GeeksforGeeks',
      short: 'GfG',
      profile: 'https://www.geeksforgeeks.org/profile/ankit77parekh',
      solved: 776,
      metrics: [
        { label: 'Solved', value: '776' }
      ],
      items: []
    }
  ]
};
