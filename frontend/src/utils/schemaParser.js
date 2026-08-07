import { Parser } from 'node-sql-parser';

/**
 * Strips comments from SQL to prevent parsing errors
 */
const preprocessSQL = (sqlContent) => {
  let cleanedSQL = sqlContent;
  
  // Remove multi-line comments /* ... */
  cleanedSQL = cleanedSQL.replace(/\/\*[\s\S]*?\*\//g, '');
  
  // Remove single-line comments -- ...
  const lines = cleanedSQL.split('\n');
  const cleanedLines = lines.map((line) => {
    let result = '';
    let inString = false;
    let stringChar = '';

    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      const nextChar = line[i + 1] || '';

      if (!inString && (char === "'" || char === '"')) {
        inString = true;
        stringChar = char;
        result += char;
      } else if (inString && char === stringChar) {
        if (nextChar === stringChar) {
          result += char + nextChar;
          i++; 
        } else {
          inString = false;
          result += char;
        }
      } else if (!inString && char === '-' && nextChar === '-') {
        break; // Found comment start, skip rest of line
      } else {
        result += char;
      }
    }
    return result;
  });

  return cleanedLines.join('\n');
};

/**
 * Safely extracts the column name from the AST node
 */
const extractColumnName = (columnObj) => {
  if (!columnObj) return '';
  if (typeof columnObj === 'string') return columnObj;
  
  if (typeof columnObj === 'object') {
    if (columnObj.column) {
      if (typeof columnObj.column === 'string') return columnObj.column;
      if (columnObj.column.value) return columnObj.column.value;
      if (columnObj.column.expr?.value) return columnObj.column.expr.value;
    }
    if (columnObj.expr?.value) return columnObj.expr.value;
    if (columnObj.value) return columnObj.value;
  }
  return 'unknown_column';
};

/**
 * Main Parsing Function for CoLab Studio
 */
export const parsePostgreSQL = (sqlCode) => {
  const parser = new Parser();
  const cleanSql = preprocessSQL(sqlCode);
  const tables = [];
  const relationships = [];

  try {
    // astify returns an array of AST nodes (one for each SQL statement)
    const astArray = parser.astify(cleanSql, { database: 'postgresql' });
    const statements = Array.isArray(astArray) ? astArray : [astArray];

    statements.forEach((stmt) => {
      // 1. Extract Tables and Columns
      if (stmt.type === 'create' && stmt.keyword === 'table') {
        const tableName = stmt.table[0]?.table || 'unknown_table';
        const columns = [];

        if (stmt.create_definitions) {
          stmt.create_definitions.forEach((def) => {
            if (def.resource === 'column') {
              columns.push({
                name: extractColumnName(def.column),
                type: def.definition?.dataType || 'VARCHAR',
                isPrimary: def.primary_key === 'primary key' || def.definition?.constraint === 'primary key',
                isNullable: def.nullable?.type !== 'not null'
              });
            }
          });
        }

        tables.push({
          id: crypto.randomUUID(),
          name: tableName,
          columns: columns
        });
      }

      // 2. Extract Alter Table Foreign Keys
      if (stmt.type === 'alter' && stmt.expr) {
        const sourceTable = stmt.table[0]?.table;
        
        stmt.expr.forEach((expression) => {
          if (expression.action === 'add' && expression.create_definitions?.constraint_type?.toLowerCase() === 'foreign key') {
            const def = expression.create_definitions;
            const sourceCol = extractColumnName(def.definition?.[0]);
            const targetTable = def.reference_definition?.table?.[0]?.table;
            const targetCol = extractColumnName(def.reference_definition?.definition?.[0]);

            if (sourceTable && targetTable && sourceCol && targetCol) {
              relationships.push({
                id: crypto.randomUUID(),
                source: sourceTable,       // Maps to React Flow edge 'source'
                target: targetTable,       // Maps to React Flow edge 'target'
                sourceHandle: sourceCol,
                targetHandle: targetCol
              });
            }
          }
        });
      }
    });

    return { tables, relationships, error: null };

  } catch (err) {
    console.error("CoLab SQL Parsing Error:", err);
    return { tables: [], relationships: [], error: err.message };
  }
};