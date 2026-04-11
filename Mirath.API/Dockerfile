FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 80
EXPOSE 443

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["src/Mirath.API/Mirath.API.csproj", "src/Mirath.API/"]
COPY ["src/Mirath.Application/Mirath.Application.csproj", "src/Mirath.Application/"]
COPY ["src/Mirath.Domain/Mirath.Domain.csproj", "src/Mirath.Domain/"]
COPY ["src/Mirath.Infrastructure/Mirath.Infrastructure.csproj", "src/Mirath.Infrastructure/"]
RUN dotnet restore "src/Mirath.API/Mirath.API.csproj"
COPY . .
WORKDIR "/src/src/Mirath.API"
RUN dotnet build "Mirath.API.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "Mirath.API.csproj" -c Release -o /app/publish

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "Mirath.API.dll"]