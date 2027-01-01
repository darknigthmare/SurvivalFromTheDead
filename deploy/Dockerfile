FROM node:22-bookworm-slim@sha256:c88745c2d38bc82ba20d2bdfdb18423b1d2b8968dbcfc6dbae140044ed14b31e
WORKDIR /opt/massilia
RUN mkdir -p /var/lib/massilia && chown node:node /var/lib/massilia
COPY --chown=node:node scripts/serve.mjs scripts/serve.mjs
COPY --chown=node:node node_modules/ws node_modules/ws
COPY --chown=node:node dist-web dist-web
ENV HOST=0.0.0.0 PORT=3000 MASSILIA_DATA=/var/lib/massilia
USER node
VOLUME /var/lib/massilia
EXPOSE 3000
HEALTHCHECK --interval=20s --timeout=5s --start-period=5s CMD ["node","-e","fetch('http://127.0.0.1:3000/sante').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]
ENTRYPOINT ["node","scripts/serve.mjs","--service"]
CMD ["4"]
