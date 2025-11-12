import { ConflictException, Injectable, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from 'src/prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import bcrypt from "bcrypt"
import { AuthResponseDto, TokenResponseDto } from './dto/auth-response.dto';
import { LoginDto } from './dto/login.dto';


@Injectable()
export class AuthService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly config: ConfigService,
        private readonly jwt: JwtService
    ) { }

    async register(dto: RegisterDto): Promise<AuthResponseDto> {
        try {

            const existingUser = await this.prisma.user.findUnique({
                where: { email: dto.email }
            })

            if (existingUser) throw new ConflictException("Bunday email aldinnan bar!")

            const salt = await bcrypt.genSalt();
            const hashPassword = await bcrypt.hash(dto.password, salt)

            const user = await this.prisma.user.create({
                data: {
                    name: dto.name,
                    email: dto.email,
                    password: hashPassword
                },
                select: {
                    name: true,
                    email: true,
                    id: true
                }
            })

            const { accessToken, refreshToken } = await this.generateTokens(user.id, user.email)

            await this.saveRefreshToken(user.id, refreshToken)

            return {
                accessToken,
                refreshToken,
                user: {
                    email: user.email,
                    id: user.id,
                    name: user.name
                }
            }

        } catch (error) {
            if (error instanceof ConflictException) throw error;

            throw new InternalServerErrorException(`Error: ${error}`)
        }

    }

    async login(dto: LoginDto): Promise<AuthResponseDto> {
        try {
            const checkUser = await this.prisma.user.findUnique({
                where: {
                    email: dto.email
                }
            })
            if (!checkUser) throw new UnauthorizedException("Email yamasa parolde qatelik bar!")

            const checkPassword = await bcrypt.compare(dto.password, checkUser.password);
            if (!checkPassword) throw new UnauthorizedException("Email yamasa parolde qatelik bar!")

            const { accessToken, refreshToken } = await this.generateTokens(checkUser.id, checkUser.email);
            await this.saveRefreshToken(checkUser.id, refreshToken);

            return {
                accessToken, refreshToken,
                user: {
                    email: checkUser.email,
                    name: checkUser.name,
                    id: checkUser.id
                }
            }

        } catch (error) {
            if (error instanceof ConflictException) throw error;

            throw new InternalServerErrorException(`Error: ${error}`)
        }
    }

    async logout(userId:number) {
        await this.prisma.refreshToken.deleteMany({
            
        })
    }

    async saveRefreshToken(userId: number, refreshToken: string) {
        const tokenSalt = await bcrypt.genSalt()
        const hashToken = await bcrypt.hash(refreshToken, tokenSalt)

        await this.prisma.refreshToken.create({
            data: {
                token: hashToken,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
                user: {
                    connect: {
                        id: userId
                    }
                }
            }
        })
    }

    async generateTokens(id: number, email: string): Promise<TokenResponseDto> {
        const payload = { id, email };

        const accessToken = await this.jwt.signAsync(payload, {
            secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
            expiresIn: this.config.getOrThrow("JWT_ACCESS_EXPIRATION")
        })

        const refreshToken = await this.jwt.signAsync(payload, {
            secret: this.config.getOrThrow('JWT_REFRESH_SECRET'),
            expiresIn: this.config.getOrThrow("JWT_REFRESH_EXPIRATION")
        })

        return { accessToken, refreshToken }
    }

}
