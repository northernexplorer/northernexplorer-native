import {StatusController} from './StatusController';
import {MigrationController} from './MigrationController';
import {ArticleController} from './ArticleController';
import {ReportController} from './ReportController';
import {NotificationController} from './NotificationController';
import {RateController} from './RateController';

export const system = {MigrationController, StatusController, ArticleController, ReportController, NotificationController, RateController};

export * from './StatusController';
export * from './ArticleController';
export * from './MigrationController';
export * from './ReportController';
export * from './NotificationController';
export * from './RateController';
