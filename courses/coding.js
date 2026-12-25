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
      solved: 1356,
      metrics: [
        { label: 'Solved', value: '1356' }
      ],
      difficulty: { easy: 422, medium: 512, hard: 422 },
      items: []
    },
    {
      id: 'hr',
      name: 'HackerRank',
      short: 'HackerRank',
      profile: 'https://www.hackerrank.com/profile/ankit77parekh',
      solved: 253,
      metrics: [
        { label: 'Problem Solving', value: '3★' },
        { label: 'Solved', value: '253' },
        { label: 'Points', value: '11336.65' }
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
      solved: 576,
      metrics: [
        { label: 'Solved', value: '576' }
      ],
      items: []
    }
  ]
};
