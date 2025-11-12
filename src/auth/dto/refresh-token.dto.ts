import { IsNotEmpty, IsString } from "class-validator";

export class RefreshTokenDto {
    @IsString({ message: 'Refresh token string bo\'lishi kerak' })
    @IsNotEmpty({ message: 'Refresh token majburiy' })
    refreshToken: string;
}