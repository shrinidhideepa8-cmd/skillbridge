// Output of backend/src/services/skillmatch.js for one sample job (regenerate if the weights change).
export const HERO_JOB = { title: 'React developer for store-owner dashboard', client: 'KiranaKart, Bengaluru', skills: ['react', 'node.js', 'postgresql'], budget: '₹900–1,500/hr', level: 'Intermediate', hours: 25 };
export const HERO_CANDIDATES = [
  {
    "name": "Arjun Mehta",
    "sub": "Full-stack · 3 yrs",
    "match": {
      "score": 85,
      "verdict": "Excellent match",
      "breakdown": [
        {
          "key": "skills",
          "weight": 45,
          "points": 33,
          "note": "3 of 3 required skills, 1 verified"
        },
        {
          "key": "budget",
          "weight": 20,
          "points": 20,
          "note": "₹1200/hr is inside the ₹900–1500 budget"
        },
        {
          "key": "experience",
          "weight": 15,
          "points": 15,
          "note": "3 yrs fits a mid-level role"
        },
        {
          "key": "availability",
          "weight": 10,
          "points": 10,
          "note": "30 hrs/week free, job needs 25"
        },
        {
          "key": "trust",
          "weight": 10,
          "points": 7.2,
          "note": "Trust score 72/100"
        }
      ],
      "matched": [
        {
          "skill": "React",
          "verified": true
        },
        {
          "skill": "Node.js",
          "verified": false
        },
        {
          "skill": "PostgreSQL",
          "verified": false
        }
      ],
      "partial": [],
      "missing": [],
      "highlights": [
        {
          "type": "good",
          "text": "Verified in React"
        },
        {
          "type": "good",
          "text": "₹1200/hr is inside the ₹900–1500 budget"
        },
        {
          "type": "good",
          "text": "30 hrs/week free, job needs 25"
        }
      ]
    }
  },
  {
    "name": "Rohan Das",
    "sub": "Vue & Laravel · 4 yrs",
    "match": {
      "score": 61,
      "verdict": "Possible match",
      "breakdown": [
        {
          "key": "skills",
          "weight": 45,
          "points": 11.7,
          "note": "0 of 3 required skills, 3 related"
        },
        {
          "key": "budget",
          "weight": 20,
          "points": 20,
          "note": "₹950/hr is inside the ₹900–1500 budget"
        },
        {
          "key": "experience",
          "weight": 15,
          "points": 15,
          "note": "4 yrs fits a mid-level role"
        },
        {
          "key": "availability",
          "weight": 10,
          "points": 10,
          "note": "30 hrs/week free, job needs 25"
        },
        {
          "key": "trust",
          "weight": 10,
          "points": 3.8,
          "note": "Trust score 38/100"
        }
      ],
      "matched": [],
      "partial": [
        {
          "skill": "React",
          "via": "Vue",
          "credit": 0.2
        },
        {
          "skill": "Node.js",
          "via": "JavaScript",
          "credit": 0.2
        },
        {
          "skill": "PostgreSQL",
          "via": "MySQL",
          "credit": 0.4
        }
      ],
      "missing": [],
      "highlights": [
        {
          "type": "info",
          "text": "No React, but knows Vue (partial credit)"
        },
        {
          "type": "info",
          "text": "No Node.js, but knows JavaScript (partial credit)"
        },
        {
          "type": "info",
          "text": "No PostgreSQL, but knows MySQL (partial credit)"
        },
        {
          "type": "good",
          "text": "₹950/hr is inside the ₹900–1500 budget"
        },
        {
          "type": "good",
          "text": "30 hrs/week free, job needs 25"
        }
      ]
    }
  },
  {
    "name": "Dev Patel",
    "sub": "Junior web dev · 1 yr",
    "match": {
      "score": 50,
      "verdict": "Possible match",
      "breakdown": [
        {
          "key": "skills",
          "weight": 45,
          "points": 11.7,
          "note": "1 of 3 required skills, 1 related"
        },
        {
          "key": "budget",
          "weight": 20,
          "points": 17.2,
          "note": "₹650/hr is below the budget range"
        },
        {
          "key": "experience",
          "weight": 15,
          "points": 7.5,
          "note": "1 yrs is under the 2+ yrs expected"
        },
        {
          "key": "availability",
          "weight": 10,
          "points": 10,
          "note": "40 hrs/week free, job needs 25"
        },
        {
          "key": "trust",
          "weight": 10,
          "points": 3.6,
          "note": "Trust score 36/100"
        }
      ],
      "matched": [
        {
          "skill": "React",
          "verified": false
        }
      ],
      "partial": [
        {
          "skill": "Node.js",
          "via": "JavaScript",
          "credit": 0.2
        }
      ],
      "missing": [
        "PostgreSQL"
      ],
      "highlights": [
        {
          "type": "info",
          "text": "No Node.js, but knows JavaScript (partial credit)"
        },
        {
          "type": "bad",
          "text": "Missing PostgreSQL"
        },
        {
          "type": "bad",
          "text": "1 yrs is under the 2+ yrs expected"
        },
        {
          "type": "good",
          "text": "40 hrs/week free, job needs 25"
        },
        {
          "type": "bad",
          "text": "Trust score 36/100"
        }
      ]
    }
  }
];
