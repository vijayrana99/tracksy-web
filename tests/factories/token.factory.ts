import { SignJWT } from 'jose';

const SECRET = () => new TextEncoder().encode(
    process.env.JWT_SECRET ?? 'test-secret-key-32-chars-minimum!'
);

export async function createTestJWT(
    userId: string,
    email = 'test@example.com',
    expiresIn = '15m'
): Promise<string> {
    return new SignJWT({ userId, email })
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setIssuedAt()
        .setExpirationTime(expiresIn)
        .sign(SECRET());
}

export async function createExpiredJWT(userId: string, email = 'test@example.com'): Promise<string> {
    return createTestJWT(userId, email, '-1s');
}
