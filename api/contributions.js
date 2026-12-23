export default async function handler(req, res) {
    const { username } = req.query;

    if (!username) {
        return res.status(400).json({ error: "Username is required" });
    }

    const query = `
    query($userName: String!) {
      user(login: $userName) {
        name
        login
        avatarUrl
        bio
        followers {
          totalCount
        }
        repositories(first: 3, orderBy: {field: STARGAZERS, direction: DESC}, ownerAffiliations: OWNER) {
          nodes {
            name
            stargazerCount
            primaryLanguage {
              name
              color
            }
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
  `;

    try {
        const response = await fetch("https://" + "api." + "github.com" + "/graphql", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
                "Content-Type": "application/json",
                "User-Agent": "GitHub-3D-City",
            },
            body: JSON.stringify({
                query,
                variables: { userName: username },
            }),
        });

        const json = await response.json();

        if (json.errors || !json.data?.user) {
            return res.status(404).json({ error: "GitHub user not found" });
        }

        return res.status(200).json(json.data.user);
    } catch (error) {
        return res.status(500).json({ error: "Failed to fetch GitHub data" });
    }
}
