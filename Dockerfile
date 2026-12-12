FROM rust:1-bookworm AS engine
WORKDIR /work
COPY Cargo.toml Cargo.lock ./
COPY src/server.rs ./src/
RUN cargo build --locked --release --bin stringfield

FROM node:24-bookworm-slim AS web
WORKDIR /work
COPY package.json package-lock.json ./
RUN npm ci --no-fund --no-audit
COPY . .
RUN npm run build

FROM debian:bookworm-slim
WORKDIR /app
COPY --from=engine /work/target/release/stringfield /usr/local/bin/stringfield
COPY --from=web /work/dist ./dist
ENV STRINGFIELD_BIND=0.0.0.0:8320
EXPOSE 8320
USER 65532:65532
ENTRYPOINT ["stringfield"]
