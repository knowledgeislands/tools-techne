const DECISION_TAG =
  /\b(?:[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*-(?!\d+\b)[A-Z0-9]+|[A-Z]{3,}[0-9]*)(?:[*`_)\]]*\s*(?:[:=\u2192]|-+>|=+>)\s*(?:[b-h](?![\w'\u2019])|[aA](?![\w'\u2019])(?=\s*$|\s*[),;:.?!\]/=\u2013\u2014]|[*`"\u201D\u2019]|\s*\(|\s*-(?:\s|$)|\s+(?:or|and|because|wins|chosen|stands)\b))|[*`_)\]]*\s+(?:[b-h](?![\w'\u2019])|[aA](?![\w'\u2019])(?=\s*(?:$|[),;:.?!*\]`"\u201D\u2019/=\u2013\u2014]|\(|-(?:\s|$))|\s+(?:or|and|is|because|on|as|wins|chosen|stands|was|to|in|for|from|with|at|of|by|over|into)\b))|[*`_]*\s+\([a-z]\))/

export default {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'subject-no-decision-tag': (parsed: { subject?: string | null }) => [
          !DECISION_TAG.test(parsed.subject ?? ''),
          'the subject must not carry a decision tag with its option letter'
        ]
      }
    }
  ],
  rules: {
    'scope-case': [2, 'always', 'kebab-case'],
    'subject-empty': [2, 'never'],
    'subject-full-stop': [2, 'never', '.'],
    'subject-no-decision-tag': [2, 'always'],
    'type-enum': [2, 'always', ['chore', 'docs', 'feat', 'fix', 'refactor', 'test']]
  }
}
