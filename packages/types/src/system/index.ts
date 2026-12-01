import {StatusController} from './StatusController';
import {MigrationController} from './MigrationController';
import {ArticleController} from './ArticleController';
import {ReportController} from './ReportController';
import {NotificationController} from './NotificationController';

export const system = {MigrationController, StatusController, ArticleController, ReportController, NotificationController};

export * from './StatusController';
export * from './ArticleController';
export * from './MigrationController';
export * from './ReportController';
export * from './NotificationController';
