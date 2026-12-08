# Build the Angular app, then serve the browser bundle from nginx, which also
# proxies /api to the backend service.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# The build peaks above 2 GB of RAM; two workers keep it inside a small machine.
RUN NG_BUILD_MAX_WORKERS=2 npm run build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/fahmak-alena-frontend/browser /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1
