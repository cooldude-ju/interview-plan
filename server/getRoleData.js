/**
 * Abstract function: get_role_data(role: string, data_type: 'questions'|'rubric') -> JSON
 * 
 * In production, implement this to fetch curated questions and rubrics from a database or external service.
 * For this demo, return a small, hard-coded example for the 'engineer' role.
 */

export async function get_role_data(role, data_type) {
  // Comprehensive role data with question pools
  const roleData = {
    'software-engineer': {
      questionPools: {
        technical: [
          'Walk me through how you would design a URL shortener like bit.ly.',
          'Explain the difference between REST and GraphQL APIs.',
          'How would you optimize a slow database query?',
          'Describe how you would implement rate limiting for an API.',
          'What are the trade-offs between SQL and NoSQL databases?',
          'How would you design a real-time chat application?',
          'Explain how you would handle authentication and authorization.',
          'Describe your approach to debugging a production issue.',
          'How would you implement caching in a web application?',
          'What is your experience with microservices architecture?'
        ],
        behavioral: [
          'Tell me about a time you had to learn a new technology quickly.',
          'Describe a situation where you had to work with a difficult team member.',
          'Tell me about a project you\'re most proud of and why.',
          'How do you handle tight deadlines and pressure?',
          'Describe a time when you made a mistake. How did you handle it?',
          'Tell me about a time you had to make a technical decision with incomplete information.',
          'How do you stay updated with new technologies and industry trends?',
          'Describe a time when you had to explain a complex technical concept to a non-technical person.',
          'Tell me about a time you disagreed with your manager\'s technical decision.',
          'How do you approach code reviews and giving feedback to teammates?'
        ],
        problemSolving: [
          'How would you approach debugging a system that randomly crashes?',
          'Walk me through your process for estimating the time required for a new feature.',
          'How would you handle a situation where your code works locally but fails in production?',
          'Describe how you would investigate and fix a memory leak.',
          'How would you optimize the performance of a web page that loads slowly?',
          'Walk me through how you would migrate a legacy system to a modern architecture.',
          'How would you approach testing a feature that involves external API calls?',
          'Describe your process for reviewing and improving existing code.',
          'How would you handle a situation where requirements change mid-project?',
          'Walk me through how you would scale an application to handle 10x more traffic.'
        ]
      },
      rubric: {
        TechnicalKnowledge: 'Understanding of programming concepts, languages, and tools',
        ProblemSolving: 'Ability to break down problems and find effective solutions',
        Communication: 'Clarity in explaining technical concepts and ideas',
        Experience: 'Relevant work experience and project examples',
        Collaboration: 'Teamwork, code reviews, and working with others'
      }
    },
    sales: {
      questionPools: {
        experiential: [
          'Tell me about your most challenging sale and how you closed it.',
          'Describe a time when you lost a big deal. What happened and what did you learn?',
          'Walk me through your typical sales process from lead to close.',
          'Tell me about a time you exceeded your sales targets. How did you do it?',
          'Describe a situation where you had to sell to a skeptical or hostile prospect.',
          'Tell me about a long sales cycle you managed. How did you keep the prospect engaged?',
          'Describe a time when you had to compete against a much larger competitor.',
          'Tell me about a customer who became one of your biggest advocates.',
          'Describe a situation where you had to recover a relationship with an unhappy client.',
          'Walk me through how you research and prepare for a sales call.'
        ],
        situational: [
          'How would you handle a prospect who says "your price is too high"?',
          'What would you do if a client wanted to cancel their contract mid-term?',
          'How would you approach selling to a prospect who has been with a competitor for years?',
          'What\'s your strategy for following up with leads who don\'t respond?',
          'How would you handle a situation where a client is unhappy with the product?',
          'What would you do if you discovered a competitor was spreading false information about your product?',
          'How would you approach upselling to an existing satisfied customer?',
          'What\'s your approach when a prospect wants features your product doesn\'t have?',
          'How would you handle objections about your company\'s reputation or size?',
          'What would you do if you realized mid-pitch that you\'re not addressing the client\'s real needs?'
        ],
        strategic: [
          'How do you identify and prioritize your prospects?',
          'What\'s your approach to building and maintaining a sales pipeline?',
          'How do you stay motivated during slow periods or after rejections?',
          'Describe your ideal customer profile for this role.',
          'How do you use CRM systems to manage your sales activities?',
          'What metrics do you track to measure your sales performance?',
          'How do you approach networking and building industry relationships?',
          'What\'s your strategy for staying informed about industry trends and competitors?',
          'How do you balance pursuing new leads with nurturing existing prospects?',
          'What role does social media play in your sales approach?'
        ]
      },
      rubric: {
        SalesSkills: 'Ability to identify needs, handle objections, and close deals',
        Communication: 'Persuasiveness, active listening, and relationship building',
        Resilience: 'Handling rejection, persistence, and maintaining motivation',
        Results: 'Track record of meeting targets and driving revenue',
        CustomerFocus: 'Understanding client needs and building long-term relationships'
      }
    },
    retail: {
      questionPools: {
        customerService: [
          'Tell me about a time you dealt with an extremely upset customer.',
          'Describe a situation where you went above and beyond for a customer.',
          'How would you handle a customer who wants to return an item without a receipt?',
          'Tell me about a time you had to explain store policies to a dissatisfied customer.',
          'Describe a situation where you helped a customer find exactly what they needed.',
          'How do you handle multiple customers who all need help at the same time?',
          'Tell me about a time you had to deal with a customer complaint about a product.',
          'Describe how you would help a customer who is unsure about what they want to buy.',
          'How would you handle a situation where a customer is being rude to other customers?',
          'Tell me about a time you turned a negative customer experience into a positive one.'
        ],
        teamwork: [
          'Describe a time when you had to help a coworker during a busy shift.',
          'Tell me about a situation where you had to cover for an absent teammate.',
          'How do you handle disagreements with coworkers during busy periods?',
          'Describe a time when you trained or mentored a new employee.',
          'Tell me about a time when you and your team had to meet a tight deadline.',
          'How do you communicate with team members during different shifts?',
          'Describe a situation where you had to ask for help from a supervisor or coworker.',
          'Tell me about a time when you noticed a coworker struggling and how you helped.',
          'How do you maintain team morale during stressful or slow periods?',
          'Describe your approach to handling conflicts between team members.'
        ],
        operations: [
          'How would you handle a busy day when you\'re short-staffed?',
          'Tell me about a time you identified a way to improve store operations.',
          'How do you prioritize tasks when you have multiple responsibilities?',
          'Describe your approach to maintaining store appearance and organization.',
          'How would you handle a situation where the cash register or POS system goes down?',
          'Tell me about a time you had to follow up on inventory or stock issues.',
          'How do you ensure accuracy when handling money and transactions?',
          'Describe your experience with opening or closing procedures.',
          'How would you handle discovering a pricing error on merchandise?',
          'Tell me about a time you helped prevent theft or loss in a retail environment.'
        ]
      },
      rubric: {
        CustomerService: 'Ability to assist customers and resolve issues effectively',
        Communication: 'Clear communication with customers and team members',
        Reliability: 'Punctuality, attendance, and dependability',
        Adaptability: 'Flexibility in handling different situations and tasks',
        TeamCollaboration: 'Working well with others and supporting team goals'
      }
    }
  };

  const r = role.toLowerCase();
  if (!roleData[r]) throw new Error(`No role data for ${role}`);
  
  if (data_type === 'questions') {
    // Randomly select questions from different pools for variety
    const pools = roleData[r].questionPools;
    const selectedQuestions = [];
    const poolKeys = Object.keys(pools);
    
    // Select 2 questions from each pool, randomly
    poolKeys.forEach(poolKey => {
      const poolQuestions = pools[poolKey];
      const shuffled = poolQuestions.sort(() => 0.5 - Math.random());
      const selected = shuffled.slice(0, 2);
      selected.forEach((text, index) => {
        selectedQuestions.push({
          id: `${poolKey}_${index + 1}`,
          text: text,
          category: poolKey
        });
      });
    });
    
    // Shuffle the final questions to mix categories
    return selectedQuestions.sort(() => 0.5 - Math.random());
  }
  
  if (data_type === 'rubric') return roleData[r].rubric;
  throw new Error('data_type must be questions or rubric');
}
