import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'github-api-middleware',
        configureServer(server) {
          server.middlewares.use('/api/contributions', async (req, res) => {
            try {
              const url = new URL(req.url, 'http://localhost')
              const username = url.searchParams.get('username') || 'torvalds'
              const query = `
                query($userName: String!) {
                  user(login: $userName) {
                    name
                    login
                    avatarUrl
                    bio
                    followers { totalCount }
                    repositories(first: 3, orderBy: {field: STARGAZERS, direction: DESC}, ownerAffiliations: OWNER) {
                      nodes {
                        name
                        stargazerCount
                        primaryLanguage { name color }
                      }
                    }
                    contributionsCollection {
                      contributionCalendar {
                        totalContributions
                        weeks {
                          contributionDays {
                            contributionCount
                            date
                            color
                          }
                        }
                      }
                    }
                  }
                }
              `
              const response = await fetch('https://' + 'api.' + 'github.com' + '/graphql', {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${env.GITHUB_TOKEN}`,
                  'Content-Type': 'application/json',
                  'User-Agent': 'GitHub-3D-City',
                },
                body: JSON.stringify({ query, variables: { userName: username } }),
              })
              const json = await response.json()
              res.setHeader('Content-Type', 'application/json')
              if (json.data?.user) {
                res.statusCode = 200
                res.end(JSON.stringify(json.data.user))
              } else {
                res.statusCode = 404
                res.end(JSON.stringify({ error: json.message || 'GitHub user not found' }))
              }
            } catch (err) {
              res.statusCode = 500
              res.end(JSON.stringify({ error: err.message }))
            }
          })
        },
      },
    ],
  }
})
