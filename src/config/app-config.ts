export interface AppConfig {
  readonly version: string
  readonly defaultRealm: string
}

export const APP_CONFIG: AppConfig = {
  version: '1.0.0',
  defaultRealm: 'svartalfheim',
}
