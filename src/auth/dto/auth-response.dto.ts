class UserDto {
    id: number
    email: string;
    name: string
}


export class AuthResponseDto {
    accessToken: string;
    refreshToken: string;
    user: UserDto
}

export class TokenResponseDto {
    accessToken: string;
    refreshToken: string;
}