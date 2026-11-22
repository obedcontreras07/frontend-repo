// utils.js – helper fetch that returns mock data when backend is unavailable
export async function mockFetch(url, options = {}) {
  // Simple mock for authentication endpoints
  if (url.endsWith('/auth/login')) {
    return { token: 'mock-token' };
  }
  if (url.endsWith('/auth/register')) {
    return { message: 'registered' };
  }
  // Mock for catalog data
  if (url.endsWith('/subjects')) {
    return [
      { _id: 'sub1', code: 'MAT101', name: 'Matemáticas I', credits: 4 },
      { _id: 'sub2', code: 'FIS101', name: 'Física I', credits: 3 },
    ];
  }
  if (url.endsWith('/sections')) {
    return [
      {
        _id: 'sec1',
        subjectId: 'sub1',
        sectionCode: 'A',
        teacherName: 'Prof. X',
        schedule: ['Lunes 08:00-10:00'],
        capacity: 30,
        enrolledCount: 12,
        status: 'active',
      },
      {
        _id: 'sec2',
        subjectId: 'sub2',
        sectionCode: 'B',
        teacherName: 'Prof. Y',
        schedule: ['Martes 10:00-12:00'],
        capacity: 25,
        enrolledCount: 9,
        status: 'active',
      },
    ];
  }
  // Default – return empty object
  return {};
}
