// Lokal ishga tushirish uchun default qiymatlar; CI ularni o'zi beradi. Haqiqiy sir emas.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://hamyon:hamyon@localhost:5432/hamyon_test';
process.env.JWT_ACCESS_SECRET ??= 'test-access-secret-not-for-production-use';
process.env.JWT_REFRESH_SECRET ??= 'test-refresh-secret-not-for-production-use';
process.env.THROTTLE_AUTH_LIMIT ??= '1000';
process.env.THROTTLE_DEFAULT_LIMIT ??= '10000';
