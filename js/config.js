export const CONFIG = {
  SUPABASE_URL: 'https://giensweplzoomafdtxiy.supabase.co',
  SUPABASE_KEY: 'sb_publishable_qP0zcXzEhSFHgzwKkApzzQ_qlWTJBKD',
  AUTH_EMAIL_DOMAIN: 'pyquest.example',

  // Сначала пробуем локальный Skulpt (vendor/skulpt/), затем CDN-зеркала
  SKULPT_SOURCES: [
    {
      label: 'local',
      core: './vendor/skulpt/skulpt.min.js',
      stdlib: './vendor/skulpt/skulpt-stdlib.js'
    },
    {
      label: 'jsdelivr',
      core: 'https://cdn.jsdelivr.net/npm/skulpt@0.11.1/skulpt.min.js',
      stdlib: 'https://cdn.jsdelivr.net/npm/skulpt@0.11.1/skulpt-stdlib.js'
    },
    {
      label: 'unpkg',
      core: 'https://unpkg.com/skulpt@0.11.1/skulpt.min.js',
      stdlib: 'https://unpkg.com/skulpt@0.11.1/skulpt-stdlib.js'
    },
    {
      label: 'skulpt.org',
      core: 'https://skulpt.org/js/skulpt.min.js',
      stdlib: 'https://skulpt.org/js/skulpt.min.js'.replace('skulpt.min.js', 'skulpt-stdlib.js')
    }
  ],

  EXEC_LIMIT_MS: 3000,
  MAX_TRACE_STEPS: 120,
  CLOUD_AUTOSAVE_MS: 8000
};
