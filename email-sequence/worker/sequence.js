// Generated from sequence.json. Edit sequence.json, then regenerate.
export default {
  "sender": {
    "from_email": "hello@outreach.getmywebsite.uk",
    "sender_name": "Kieran from GetMyAgency",
    "reply_to": "hello@getmyagency.co.uk"
  },
  "schedule_days": [
    0,
    2,
    4,
    7,
    9
  ],
  "links": {
    "sample": "https://getmyagency.co.uk/shop/#inside",
    "shop": "https://getmyagency.co.uk/shop/",
    "buy": "https://getmyagency.co.uk/shop/#buy"
  },
  "confirm": {
    "subject": "Please confirm your email to get the free Demo Checklist",
    "preheader": "One click and I'll send you the Demo Checklist and three samples.",
    "body": [
      "Hi {{first_name|there}},",
      "Thanks for asking for the free Demo Checklist. Please confirm your email address and I'll send it over:",
      "[BUTTON:Yes, send me the checklist|{{confirm_url}}]",
      "Once you've confirmed, I'll email you the Demo Checklist and the Blueprint samples, then four short emails over the next week or so about how I build demos and sell websites to local businesses.",
      "If you didn't ask for this, just ignore this email and you won't hear from me."
    ],
    "design": {
      "label": "Confirm your email",
      "headline": [
        "One quick click",
        {
          "accent": "to get your checklist."
        }
      ],
      "blocks": [
        {
          "after": 4,
          "type": "demo",
          "file": "demo-church-plumbing.jpg",
          "width": 1040,
          "height": 685,
          "alt": "GetMyWebsite demo website for Church Plumbing and Heating",
          "caption": "Church Plumbing and Heating",
          "href": "https://getmyagency.co.uk/shop/#inside"
        }
      ]
    }
  },
  "emails": [
    {
      "step": 1,
      "day": 0,
      "subject": "Your free Demo Checklist and Blueprint samples",
      "preheader": "Download the 20-point checklist and see three pages from inside the £27 Blueprint.",
      "body": [
        "Hi {{first_name|there}},",
        "Thanks for confirming. Here are your three free samples from inside the AI Website Agency Blueprint:",
        "[BUTTON:Read the free samples|https://getmyagency.co.uk/shop/#inside]",
        "They show three things I do in my own business: how I compare my £20 and £35 monthly plans, the checks I make on a demo before I show it to an owner, and how I priced a customer upgrade.",
        "Here's your free 20-point Demo Checklist: what I check before a demo goes to an owner.",
        "[BUTTON:Download the Demo Checklist (PDF)|https://getmyagency.co.uk/free/demo-checklist.pdf]",
        "A bit about me: I started GetMyWebsite in September 2026, building websites for UK trade businesses. I build 40 website demos a day with about an hour of my time.",
        "Over the next week or so I'll send you four short emails about how that works, what I've learned and what's in the full Blueprint.",
        "If you've got a question, just reply to this email.",
        "Kieran\nGetMyAgency"
      ],
      "design": {
        "label": "Email 1 of 5",
        "headline": [
          "Your free",
          {
            "accent": "Demo Checklist."
          }
        ],
        "blocks": [
          {
            "after": 5,
            "type": "demo",
            "file": "demo-white-rose-repointing.jpg",
            "width": 1040,
            "height": 685,
            "alt": "GetMyWebsite demo website for White Rose Repointing",
            "caption": "White Rose Repointing",
            "href": "https://getmyagency.co.uk/shop/#inside"
          },
          {
            "after": 6,
            "type": "stats",
            "title": "How I work",
            "items": [
              {
                "value": "40",
                "label": "website demos a day"
              },
              {
                "value": "~1 hour",
                "label": "of my own time"
              }
            ]
          }
        ]
      }
    },
    {
      "step": 2,
      "day": 2,
      "subject": "What my hour a day actually covers",
      "preheader": "40 demos a day, and the bit that still needs me.",
      "body": [
        "Hi {{first_name|there}},",
        "When I say I build 40 website demos a day with about an hour of my time, people usually ask what that hour is spent on.",
        "Most of it goes on checking. I use AI to find local businesses in batches of ten and build demos based on my finished sites. Then I check the photos, the service pages and the contact links before an owner sees anything.",
        "That hour is my hands-on time for the day's batch. The AI can keep working while I'm doing something else. Sales conversations, revisions, launches and ongoing client work take extra time, and your pace will depend on your tools and experience.",
        "The free samples include the demo checks I use:",
        "[LINK:See the demo checks|https://getmyagency.co.uk/shop/#inside]",
        "Next time: how things went between September and December.",
        "Kieran\nGetMyAgency"
      ],
      "design": {
        "label": "Email 2 of 5",
        "headline": [
          "40 website demos a day.",
          {
            "accent": "About an hour of my time."
          }
        ],
        "blocks": [
          {
            "after": 2,
            "type": "demo",
            "file": "demo-cm-fencing.jpg",
            "width": 1040,
            "height": 685,
            "alt": "GetMyWebsite demo website for CM Fencing and Landscaping",
            "caption": "CM Fencing and Landscaping",
            "href": "https://getmyagency.co.uk/shop/#inside"
          }
        ]
      }
    },
    {
      "step": 3,
      "day": 4,
      "subject": "From September to £729 a month",
      "preheader": "My own figures from 27 December, before costs.",
      "body": [
        "Hi {{first_name|there}},",
        "I started GetMyWebsite in September 2026. By 27 December, my dashboard showed £729 in monthly revenue before costs, from 22 customer accounts (including internal ones), with 71 open leads in the pipeline.",
        "That's my business, not a promise of what anyone else will make. What I can show you is how I did it.",
        "The demos gave me something specific to show each owner. I offer a website for £149 upfront or £20 a month, and for £35 a month I include basic SEO. Stripe collects the recurring payments and my CRM tracks when each site needs a check.",
        "The £27 Blueprint walks through this: how I brief the AI, check the result, show the owner a demo and offer a website for £20 or £35 a month.",
        "[BUTTON:See the Blueprint · £27|https://getmyagency.co.uk/shop/#buy]",
        "Kieran\nGetMyAgency"
      ],
      "design": {
        "label": "Email 3 of 5",
        "headline": [
          "From September",
          {
            "accent": "to December."
          }
        ],
        "blocks": [
          {
            "after": 1,
            "type": "stats",
            "title": "My dashboard on 27 December 2026",
            "items": [
              {
                "value": "£729",
                "label": "a month, before costs"
              },
              {
                "value": "22",
                "label": "customer accounts"
              },
              {
                "value": "71",
                "label": "open leads"
              }
            ],
            "note": "Customer accounts include internal ones."
          },
          {
            "after": 3,
            "type": "demo",
            "file": "demo-mb-carpentry.jpg",
            "width": 1040,
            "height": 685,
            "alt": "GetMyWebsite demo website for MB Carpentry Interiors",
            "caption": "MB Carpentry Interiors",
            "href": "https://getmyagency.co.uk/shop/"
          }
        ]
      }
    },
    {
      "step": 4,
      "day": 7,
      "subject": "Two websites, £109 a month",
      "preheader": "How one monthly agreement covers two customer websites.",
      "body": [
        "Hi {{first_name|there}},",
        "One of my monthly agreements covers two websites: Coast to Coast and The Exmouth Waste Man.",
        "I agreed £60 for both sites and £49 for SEO across the pair, which comes to £109 a month.",
        "The useful part is how it's organised. When one customer has more than one site, I track the customers, sites and recurring tasks separately, so a shared subscription covers every site that's due a check.",
        "That's one of the eight parts of the Blueprint. The others cover finding prospects, building a demo from a finished site, showing how enquiries work on a phone, setting up monthly payments, launching on a customer's domain, pricing an upgrade and automating checks and reports.",
        "[LINK:See what's inside the Blueprint|https://getmyagency.co.uk/shop/]",
        "Kieran\nGetMyAgency"
      ],
      "design": {
        "label": "Email 4 of 5",
        "headline": [
          "Two websites.",
          {
            "accent": "One £109 agreement."
          }
        ],
        "blocks": [
          {
            "after": 2,
            "type": "stats",
            "tone": "yellow",
            "title": "One monthly agreement for 2 sites",
            "items": [
              {
                "value": "£60",
                "label": "both websites"
              },
              {
                "value": "£49",
                "label": "SEO across the pair"
              },
              {
                "value": "£109",
                "label": "total a month"
              }
            ]
          }
        ]
      }
    },
    {
      "step": 5,
      "day": 9,
      "subject": "The full Blueprint is £27",
      "preheader": "A quick recap, and where to go next.",
      "body": [
        "Hi {{first_name|there}},",
        "This is the last email in this short series, so here's a quick recap.",
        "I build 40 website demos a day with about an hour of my time. The £27 AI Website Agency Blueprint is the eight-part guide to how I do it: finding prospects, building a personalised demo and taking monthly payments, using my £20 and £35 plans, real upgrade examples and launch checks.",
        "[BUTTON:Get the Blueprint · £27|https://getmyagency.co.uk/shop/#buy]",
        "It's a one-off payment for the digital guide. Software and CRM access aren't included, and you'd budget separately for any paid AI plan, domains, hosting and payment processing.",
        "If you want more later, there are optional extras after checkout: the Agency Starter Kit (£47), the Premium Website Template Vault (£97), the Agency Automation System (£147) and a Done For You agency setup (£997).",
        "Thanks for reading. If you've got a question before you decide, just reply and ask.",
        "Kieran\nGetMyAgency"
      ],
      "design": {
        "label": "Email 5 of 5",
        "headline": [
          "The full Blueprint.",
          {
            "accent": "£27, one-off."
          }
        ],
        "blocks": [
          {
            "after": 2,
            "type": "demo",
            "file": "demo-lcs-driveways.jpg",
            "width": 1040,
            "height": 685,
            "alt": "GetMyWebsite demo website for LCS Driveways and Garden Services",
            "caption": "LCS Driveways and Garden Services",
            "href": "https://getmyagency.co.uk/shop/"
          },
          {
            "at": 3,
            "type": "product",
            "file": "blueprint-cover.jpg",
            "width": 1200,
            "height": 630,
            "alt": "AI Website Agency Blueprint by GetMyAgency, £27"
          }
        ]
      }
    }
  ],
  "footer_note": "You're receiving this because you asked for the free Demo Checklist and Blueprint samples at getmyagency.co.uk/shop. GetMyAgency, UK. Privacy: https://getmyagency.co.uk/privacy/ . Unsubscribe using the link below."
};
