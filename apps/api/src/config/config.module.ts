import { Global, Inject, Module } from '@nestjs/common';
import { type Env, loadEnv } from './env.js';

export const ENV = Symbol('ENV');

/** Injects the validated environment: `constructor(@InjectEnv() env: Env)`. */
export const InjectEnv = (): ParameterDecorator => Inject(ENV);

@Global()
@Module({
  providers: [{ provide: ENV, useFactory: (): Env => loadEnv() }],
  exports: [ENV],
})
export class AppConfigModule {}
