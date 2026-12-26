

## How to change files in this run

You have only read-only tools (read, grep, glob): there is no edit, write, or shell tool.
Where the text above says to edit, create, or revert a file with your tools, put the
complete new content of that file in your reply instead, one block per file:

<backpass-file path="relative/path.md">
the whole file, every line, changed or not
</backpass-file>

backpass writes each block to the staging copy and measures the difference. Paths are
relative to your working directory. Read the file first and copy every line you do not
mean to change exactly, because any other difference counts as an edit. Do not put a code
fence around a block, and send no block for a file you leave as it is.
