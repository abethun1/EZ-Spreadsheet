# EZ Spreadsheet

## Minimum requirements: Node v20.19.0

## How to run
`npm install`
`npm run dev`

-------------------------------------------------------------------------------------
## About this Project

This is a basic - intermediate spreadsheet application you can pull and start using out the gate with no sign up needed. The main purpose of this app is to have quick built-in tools to manage a spreadsheet data and manipulate it with basic easy to use built in functions and formulas. I made this in a couple of days while practicing my typescript, HTML, and CSS. The formulas are a mix of me and codex prompting and the CSS is from ChatGPT prompting and edited by me to get exactly the right feel and look. This is completely free, feel free to use it for personal tracking and spreadsheet making! 

### Breakdown of the functionality

- Create New Table: Allows user to create a table based on row and column size or import a .csv file

- Table Formulas 
    - Organizational formulas allow sorting of rows, columns or ranges based on ascending or descending order. *Note: When sorting the data types must be the same*

    - Operational formulas allow a range of different Math functions to be used on a range of cells and then stored in another cell. The result cell will change based on the cells it was previously tied to unless you clear the cell *Note: These formulas only work with number data types* 

- You can add rows or columns as well as delete them and the table will adjust accordingly *Note: If you want to delete a specific cell or column you can click on the respective letter or number and the whole range will be highlighted. Use the delete key to remove the data or respective action to remove and resize the table accordingly*

- Clear a cell to remove the data and unbind any formulas

- Clear the table to clear the entire table

- Quick Functions

    - Column and Row Headers can be set to make the respective first row or column bold

    - The sort by column or row button can be used to rearrange the entire table based on the ascending order of the respective row or column selected

    - The basic math functions here only use specific cells and not a full range

- Settings Button

    - Print functionality allows you to print or save the spreadsheet as a PDF

    - Save CSV allows you to save the spreadsheet as a .csv to import somewhere else

