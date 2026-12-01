import { PrismaService } from './prisma/prisma.service.js';
export declare class AppService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    getHello(): string;
    getDatabaseHealth(): Promise<{
        status: string;
        database: string;
        userCount: number;
    }>;
}
