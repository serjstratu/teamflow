import { AppService } from './app.service.js';
export declare class AppController {
    private readonly appService;
    constructor(appService: AppService);
    getHello(): string;
    getDatabaseHealth(): Promise<{
        status: string;
        database: string;
        userCount: number;
    }>;
}
