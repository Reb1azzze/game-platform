import * as dotenv from 'dotenv';
import * as path from 'path';

// Загружаем переменные из .env.test перед каждым тестовым файлом
dotenv.config({ path: path.resolve(__dirname, '.env.test') });