import { Module } from '@nestjs/common';
import { ExpoPushClient } from './expo-push.client';
import { PushTokenController } from './push-token.controller';
import { ReminderService } from './reminder.service';

@Module({
  controllers: [PushTokenController],
  providers: [ExpoPushClient, ReminderService],
})
export class NotificationModule {}
