import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { OtpService } from './otp.service.js';
import { GoogleAuthService } from './google.service.js';

@Module({ controllers: [AuthController], providers: [AuthService, OtpService, GoogleAuthService], exports: [AuthService, OtpService] })
export class AuthModule {}
